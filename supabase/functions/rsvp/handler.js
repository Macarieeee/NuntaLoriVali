import { validateRsvp } from "../_shared/validation.js";
import { COLUMNS, escapeHtml } from "../_shared/data.js";
import { createExcel } from "../_shared/excel.js";
const uuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
const hash = async (value) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
const base64 = (bytes) => {
  let text = "";
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text);
};
export function mailConfig(env) {
  const testMode = String(env.EMAIL_TEST_MODE).toLowerCase() === "true";
  const testRecipient = (env.EMAIL_TO || "").trim();
  const recipients = testMode
    ? /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(testRecipient)
      ? [testRecipient]
      : []
    : (env.NOTIFICATION_EMAILS || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
  return {
    testMode,
    from:
      env.EMAIL_FROM ||
      env.RESEND_FROM ||
      (testMode ? "onboarding@resend.dev" : ""),
    to: recipients,
  };
}
export function emailEnvelope(answer, env) {
  const config = mailConfig(env);
  const link = /^https:\/\//.test(env.SITE_URL || "")
    ? env.SITE_URL.replace(/\/$/, "") + "/admin"
    : "";
  const values = COLUMNS.filter(([key]) => key !== "updated_at");
  const text = values
    .map(([key, label]) => label + ": " + answer[key])
    .join("\n");
  return {
    from: config.from,
    to: config.to,
    subject:
      "Răspuns nuntă: " +
      answer.nume.replace(/[\r\n]/g, " ") +
      " — " +
      answer.vine,
    text: text + (link ? "\n\nDashboard: " + link : ""),
    html:
      '<div style="font:16px/1.5 Arial,sans-serif;color:#443822"><h1>Loredana &amp; Valentin</h1><h2>Răspuns la invitație</h2><table>' +
      values
        .map(
          ([key, label]) =>
            '<tr><th style="text-align:left;padding:8px">' +
            escapeHtml(label) +
            '</th><td style="padding:8px;white-space:pre-wrap">' +
            escapeHtml(answer[key]) +
            "</td></tr>",
        )
        .join("") +
      "</table>" +
      (link
        ? '<p><a href="' + escapeHtml(link) + '">Deschide dashboardul</a></p>'
        : "") +
      "</div>",
    attachments: [
      {
        filename: "Confirmare.xlsx",
        content: base64(
          createExcel([{ ...answer, updated_at: new Date().toISOString() }]),
        ),
      },
    ],
  };
}
export async function deliverEmail(db, id, env, fetcher = fetch) {
  const config = mailConfig(env);
  if (!env.RESEND_API_KEY || !config.from || !config.to.length) {
    await db.rpc("finish_rsvp_email", {
      p_id: id,
      p_sent: false,
      p_provider_id: null,
      p_error_code: "not_configured",
    });
    return "failed";
  }
  const { data: job, error } = await db.rpc("claim_rsvp_email", {
    p_id: id,
    p_from: config.from,
    p_to: config.to,
  });
  if (error) return "pending";
  if (job.state === "sent") return "sent";
  if (job.state === "expired") return "expired";
  if (job.state !== "ready") return "pending";
  // An old production job must never reach the couple while test mode is enabled.
  if (
    config.testMode &&
    (job.envelope?.to?.length !== 1 ||
      job.envelope.to[0] !== config.to[0] ||
      job.envelope.from !== config.from)
  ) {
    await db.rpc("finish_rsvp_email", {
      p_id: id,
      p_sent: false,
      p_provider_id: null,
      p_error_code: "test_recipient_mismatch",
    });
    return "failed";
  }
  let sent = false,
    providerId = null,
    errorCode = "not_configured";
  try {
    if (env.RESEND_API_KEY && job.envelope?.from) {
      const response = await fetcher("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + env.RESEND_API_KEY,
          "Content-Type": "application/json",
          "Idempotency-Key": "rsvp/" + id,
        },
        body: JSON.stringify(job.envelope),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json();
      sent = response.ok && typeof result.id === "string";
      providerId = sent ? result.id : null;
      errorCode = sent ? null : "resend_" + response.status;
    }
  } catch {
    errorCode = "network_or_timeout";
  }
  const { error: finishError } = await db.rpc("finish_rsvp_email", {
    p_id: id,
    p_sent: sent,
    p_provider_id: providerId,
    p_error_code: errorCode,
  });
  if (finishError) return "pending";
  return sent ? "sent" : "failed";
}
export function createHandler({ db, env, fetcher = fetch }) {
  return async (request) => {
    const origin = request.headers.get("origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const headers = {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      Vary: "Origin",
    };
    if (allowed.includes(origin))
      Object.assign(headers, {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers":
          "authorization, apikey, content-type, x-client-info",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      });
    const reply = (status, data) =>
      new Response(JSON.stringify(data), { status, headers });
    if (origin && !allowed.includes(origin))
      return reply(403, { error: "Originea cererii nu este permisă." });
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    if (request.method !== "POST")
      return reply(405, { error: "Folosește POST." });
    try {
      // Bound the actual streamed body, not only the caller-supplied Content-Length.
      if (Number(request.headers.get("content-length")) > 20000)
        return reply(413, { error: "Formularul este prea mare." });
      const reader = request.body?.getReader();
      let size = 0;
      const chunks = [];
      if (!reader) return reply(400, { error: "Lipsește formularul." });
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 20000) {
          await reader.cancel();
          return reply(413, { error: "Formularul este prea mare." });
        }
        chunks.push(value);
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const c of chunks) {
        bytes.set(c, offset);
        offset += c.length;
      }
      let body;
      try {
        body = JSON.parse(new TextDecoder().decode(bytes));
      } catch {
        return reply(400, { error: "Formular invalid." });
      }
      if (!body || typeof body !== "object" || Array.isArray(body))
        return reply(400, { error: "Formular invalid." });
      if (body.action === "retry-email") {
        const bearer = request.headers
          .get("authorization")
          ?.replace(/^Bearer\s+/i, "");
        if (!bearer) return reply(401, { error: "Autentifică-te din nou." });
        const { data: userData, error: authError } =
          await db.auth.getUser(bearer);
        if (authError || !userData?.user)
          return reply(401, { error: "Autentifică-te din nou." });
        const { data: admin, error: adminError } = await db
          .from("wedding_admins")
          .select("user_id")
          .eq("user_id", userData.user.id)
          .maybeSingle();
        if (adminError || !admin)
          return reply(403, { error: "Nu ai acces la dashboard." });
        if (!uuid(body.request_id))
          return reply(400, { error: "Cerere invalidă." });
        const notification = await deliverEmail(
          db,
          body.request_id,
          env,
          fetcher,
        );
        if (notification === "expired")
          return reply(409, {
            error:
              "Au trecut peste 23 de ore de la prima încercare. Verifică mesajul în Resend înainte de o retrimitere manuală.",
          });
        return reply(200, { notification });
      }
      if (
        !uuid(body.id) ||
        !uuid(body.request_id) ||
        typeof body.edit_token !== "string" ||
        !/^[a-f0-9]{64}$/.test(body.edit_token)
      )
        return reply(400, { error: "Reîncarcă pagina și încearcă din nou." });
      if (body.website) return reply(400, { error: "Formular invalid." });
      let answer;
      try {
        if (!body.answer || typeof body.answer !== "object")
          throw new Error("Formular invalid.");
        answer = validateRsvp(body.answer);
      } catch (error) {
        return reply(400, { error: error.message });
      }
      if (!env.RSVP_RATE_LIMIT_SALT)
        return reply(503, {
          error:
            "Confirmările nu sunt disponibile momentan. Încearcă din nou mai târziu.",
        });
      const ip =
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        "unknown";
      const ipKey = await hash(env.RSVP_RATE_LIMIT_SALT + ":" + ip);
      for (const [key, limit] of [
        ["global", 1000],
        ["ip:" + ipKey, 30],
      ]) {
        const { data: ok, error } = await db.rpc("consume_rsvp_limit", {
          p_key: key,
          p_limit: limit,
        });
        if (error)
          return reply(503, {
            error: "Confirmările nu sunt disponibile momentan.",
          });
        if (!ok)
          return reply(429, {
            error:
              "Prea multe încercări. Revino peste o oră sau contactează mirii.",
          });
      }
      const { data: id, error } = await db.rpc("submit_rsvp", {
        p_id: body.id,
        p_edit_hash: await hash(body.edit_token),
        p_request_id: body.request_id,
        p_answer: answer,
        p_envelope: emailEnvelope(answer, env) || {},
      });
      if (error) {
        if (/edit_denied|request_conflict/.test(error.message || ""))
          return reply(409, {
            error:
              "Acest răspuns nu poate fi modificat din această sesiune. Contactează mirii.",
          });
        return reply(503, {
          error: "Răspunsul nu a putut fi salvat. Încearcă din nou.",
        });
      }
      // Never turn a mail failure into a failed RSVP after the database has committed.
      let notification = "pending";
      try {
        notification = await deliverEmail(db, id, env, fetcher);
      } catch {
        /* response is already durable */
      }
      return reply(200, {
        saved: true,
        notification: notification === "expired" ? "failed" : notification,
      });
    } catch {
      return reply(500, {
        error: "Conexiunea a fost întreruptă. Încearcă din nou.",
      });
    }
  };
}
