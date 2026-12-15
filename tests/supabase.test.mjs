import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { validateRsvp } from "../supabase/functions/_shared/validation.js";
import {
  filterRows,
  totals,
  localDate,
} from "../supabase/functions/_shared/data.js";
import { createExcel } from "../supabase/functions/_shared/excel.js";
import { createHandler } from "../supabase/functions/rsvp/handler.js";
import { unzipSync, strFromU8 } from "fflate";
const valid = {
  nume: "Ștefan Popescu",
  tel: "0722000000",
  vine: "Da",
  insotitor: "Da",
  nume_insotitor: "Ana",
  copii: "Da",
  nr_copii: 1,
  varste_copii: "5 ani",
  total: 3,
  m_normal: 2,
  m_veg: 1,
  meniuri: "Ștefan: Normal; Ana: Vegetarian; Copil: Normal",
  cazare: "Da",
  pers_cazare: 3,
  detalii: "=SUM(1)",
  mesaj: "<script>alert(1)</script>",
};
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema public,auth to anon,authenticated,service_role;
grant execute on function auth.uid() to anon,authenticated,service_role;`);
await db.exec(
  readFileSync("supabase/migrations/202612150001_rsvp.sql", "utf8").replace(
    /^\uFEFF/,
    "",
  ),
);
const adminId = randomUUID(),
  outsiderId = randomUUID();
await db.query("insert into auth.users values ($1),($2)", [
  adminId,
  outsiderId,
]);
await db.query("insert into public.wedding_admins values ($1)", [adminId]);
const rpcArgs = {
  consume_rsvp_limit: ["p_key", "p_limit"],
  submit_rsvp: [
    "p_id",
    "p_edit_hash",
    "p_request_id",
    "p_answer",
    "p_envelope",
  ],
  claim_rsvp_email: ["p_id", "p_from", "p_to"],
  finish_rsvp_email: ["p_id", "p_sent", "p_provider_id", "p_error_code"],
};
async function rpc(name, args) {
  try {
    const keys = rpcArgs[name];
    const result = await db.query(
      `select public.${name}(${keys.map((_, i) => "$" + (i + 1)).join(",")}) as result`,
      keys.map((k) =>
        typeof args[k] === "object" && args[k] !== null
          ? JSON.stringify(args[k])
          : args[k],
      ),
    );
    return { data: result.rows[0].result, error: null };
  } catch (error) {
    return { data: null, error };
  }
}
const client = {
  rpc,
  auth: {
    getUser: async (token) =>
      token === "admin-token"
        ? { data: { user: { id: adminId } } }
        : { data: { user: null }, error: new Error("unauthorized") },
  },
  from: () => ({
    select: () => ({
      eq: () => ({
        maybeSingle: async () => ({ data: { user_id: adminId }, error: null }),
      }),
    }),
  }),
};
const env = {
  ALLOWED_ORIGINS: "https://wedding.test",
  SITE_URL: "https://wedding.test",
  RSVP_RATE_LIMIT_SALT: "test-salt",
  RESEND_FROM: "Wedding <invite@wedding.test>",
  NOTIFICATION_EMAILS: "one@example.com,two@example.com",
  RESEND_API_KEY: "test-key",
};
const envelope = {
  from: env.RESEND_FROM,
  to: ["one@example.com"],
  text: "test",
};
const request = (body, headers = {}) =>
  new Request("https://edge.test/rsvp", {
    method: "POST",
    headers: {
      origin: "https://wedding.test",
      "content-type": "application/json",
      "x-forwarded-for": randomUUID(),
      ...headers,
    },
    body: JSON.stringify(body),
  });
const submission = () => ({
  id: randomUUID(),
  request_id: randomUUID(),
  edit_token: "ab".repeat(32),
  answer: valid,
});
async function save(
  s,
  answer = validateRsvp(valid),
  editHash = "a".repeat(64),
) {
  return rpc("submit_rsvp", {
    p_id: s.id,
    p_request_id: s.request_id,
    p_edit_hash: editHash,
    p_answer: answer,
    p_envelope: envelope,
  });
}

test("validates totals, companion, child counts, menus, lodging and clears declined fields", () => {
  assert.equal(validateRsvp(valid).total, 3);
  const declined = validateRsvp({ ...valid, vine: "Nu" });
  assert.equal(declined.total, 0);
  assert.equal(declined.meniuri, "");
  assert.equal(declined.cazare, "");
  for (const patch of [
    { nume: "" },
    { vine: "Maybe" },
    { nume_insotitor: "" },
    { nr_copii: 7 },
    { total: 8 },
    { m_veg: 4 },
    { pers_cazare: 4 },
    { m_normal: "NaN" },
  ])
    assert.throws(() => validateRsvp({ ...valid, ...patch }));
});
test("filters combine, ignore accents and use Romanian calendar dates; totals cover all matches", () => {
  const rows = [
    { ...valid, updated_at: "2026-12-14T22:30:00Z" },
    {
      ...validateRsvp({ ...valid, nume: "Maria", vine: "Nu" }),
      updated_at: "2026-12-14T12:00:00Z",
    },
  ];
  const filtered = filterRows(rows, {
    search: "stefan",
    attendance: "Da",
    stay: "Da",
    kids: "Da",
    plus: "Da",
    menu: "veg",
    from: "2026-12-15",
    to: "2026-12-15",
  });
  assert.equal(filtered.length, 1);
  assert.equal(totals(filtered)[1][1], 3);
  assert.equal(localDate(rows[0].updated_at), "2026-12-15 00:30:00");
  assert.throws(() =>
    filterRows(rows, { from: "2026-12-16", to: "2026-12-14" }),
  );
});
test("real XLSX archive keeps formulas as strings, phone leading zeros and numeric totals", () => {
  const bytes = createExcel([{ ...valid, updated_at: "2026-12-15T10:00:00Z" }]);
  const archive = unzipSync(bytes);
  const sheet = strFromU8(archive["xl/worksheets/sheet1.xml"]);
  assert.match(sheet, /0722000000/);
  assert.match(sheet, /t="inlineStr"/);
  assert.match(sheet, /&lt;script&gt;/);
  assert.match(sheet, /=SUM\(1\)/);
  assert.ok(!sheet.includes("<f>"));
  assert.match(sheet, /<v>3<\/v>/);
  mkdirSync("output", { recursive: true });
  writeFileSync("output/supabase-export-test.xlsx", bytes);
});
test("database enforces idempotency, protects updates by edit secret and preserves one row per response", async () => {
  const s = submission();
  assert.equal((await save(s)).error, null);
  assert.equal((await save(s)).data, s.request_id);
  assert.match(
    (
      await save(
        { ...s, request_id: randomUUID() },
        validateRsvp(valid),
        "b".repeat(64),
      )
    ).error.message,
    /edit_denied/,
  );
  assert.match(
    (await save(s, validateRsvp({ ...valid, vine: "Nu" }))).error.message,
    /request_conflict/,
  );
  assert.equal(
    (
      await save(
        { ...s, request_id: randomUUID() },
        validateRsvp({ ...valid, vine: "Nu" }),
      )
    ).error,
    null,
  );
  const rows = (
    await db.query("select * from public.rsvps where id=$1", [s.id])
  ).rows;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].total, 0);
  const invalid = await save(submission(), {
    ...validateRsvp(valid),
    total: 6,
  });
  assert.ok(invalid.error);
});
test("RLS denies anonymous reads, nonadmin reads, authenticated writes and service-only RPCs", async () => {
  try {
    await db.exec("set role anon");
    await assert.rejects(
      db.query("select * from public.rsvps"),
      /permission denied/,
    );
    await assert.rejects(
      db.query("select public.consume_rsvp_limit($1,1)", ["attack"]),
      /permission denied/,
    );
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      outsiderId,
    ]);
    await db.exec("set role authenticated");
    assert.equal((await db.query("select * from public.rsvps")).rows.length, 0);
    await assert.rejects(
      db.query("select * from private.email_jobs"),
      /permission denied/,
    );
    await assert.rejects(
      db.query("delete from public.rsvps"),
      /permission denied/,
    );
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      adminId,
    ]);
    await db.exec("set role authenticated");
    assert.ok((await db.query("select * from public.rsvps")).rows.length > 0);
    await assert.rejects(
      db.query("delete from public.rsvps"),
      /permission denied/,
    );
  } finally {
    await db.exec("reset role");
  }
});
test("database rate limit is atomic; expired windows reset", async () => {
  assert.equal(
    (await rpc("consume_rsvp_limit", { p_key: "limit-test", p_limit: 2 })).data,
    true,
  );
  assert.equal(
    (await rpc("consume_rsvp_limit", { p_key: "limit-test", p_limit: 2 })).data,
    true,
  );
  assert.equal(
    (await rpc("consume_rsvp_limit", { p_key: "limit-test", p_limit: 2 })).data,
    false,
  );
  await db.query(
    "update private.rate_limits set window_start=now()-interval '61 minutes' where key='limit-test'",
  );
  assert.equal(
    (await rpc("consume_rsvp_limit", { p_key: "limit-test", p_limit: 2 })).data,
    true,
  );
});
test("mail leases prevent concurrent delivery and sent jobs never resend; old ambiguous attempts expire", async () => {
  const s = submission();
  await save(s);
  const args = {
    p_id: s.request_id,
    p_from: env.RESEND_FROM,
    p_to: ["one@example.com"],
  };
  assert.equal((await rpc("claim_rsvp_email", args)).data.state, "ready");
  assert.equal((await rpc("claim_rsvp_email", args)).data.state, "busy");
  await rpc("finish_rsvp_email", {
    p_id: s.request_id,
    p_sent: true,
    p_provider_id: "mail-1",
    p_error_code: null,
  });
  assert.equal((await rpc("claim_rsvp_email", args)).data.state, "sent");
  const old = submission();
  await save(old);
  await db.query(
    "update private.email_jobs set first_attempt_at=now()-interval '25 hours' where id=$1",
    [old.request_id],
  );
  assert.equal(
    (await rpc("claim_rsvp_email", { ...args, p_id: old.request_id })).data
      .state,
    "expired",
  );
});
test("HTTP saves before mailing; Resend failure leaves response durable and authorized retry succeeds", async () => {
  const s = submission();
  let calls = 0,
    mail;
  const fail = createHandler({
    db: client,
    env,
    fetcher: async () => {
      calls++;
      return Response.json({ message: "unavailable" }, { status: 503 });
    },
  });
  const response = await fail(request(s));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    saved: true,
    notification: "failed",
  });
  assert.equal(
    (
      await db.query(
        "select notification_status from public.rsvps where id=$1",
        [s.id],
      )
    ).rows[0].notification_status,
    "failed",
  );
  const success = createHandler({
    db: client,
    env,
    fetcher: async (_url, options) => {
      calls++;
      mail = JSON.parse(options.body);
      assert.equal(options.headers["Idempotency-Key"], "rsvp/" + s.request_id);
      return Response.json({ id: "resend-1" });
    },
  });
  assert.equal(
    (
      await success(
        request({ action: "retry-email", request_id: s.request_id }),
      )
    ).status,
    401,
  );
  const retried = await success(
    request(
      { action: "retry-email", request_id: s.request_id },
      { authorization: "Bearer admin-token" },
    ),
  );
  assert.equal((await retried.json()).notification, "sent");
  assert.equal(calls, 2);
  assert.equal(mail.to.length, 2);
  assert.ok(mail.html.includes("&lt;script&gt;"));
  assert.ok(!mail.html.includes("<script>"));
  assert.equal(mail.attachments[0].filename, "Confirmare.xlsx");
  await success(request(s));
  assert.equal(calls, 2, "duplicate request must not resend");
});
test("unconfigured mail can be retried after setup without losing the response", async () => {
  const s = submission();
  const missing = createHandler({
    db: client,
    env: {
      ...env,
      RESEND_FROM: "",
      RESEND_API_KEY: "",
      NOTIFICATION_EMAILS: "",
    },
  });
  assert.equal((await (await missing(request(s))).json()).saved, true);
  const working = createHandler({
    db: client,
    env,
    fetcher: async (_url, options) => {
      const mail = JSON.parse(options.body);
      assert.equal(mail.from, env.RESEND_FROM);
      assert.equal(mail.to.length, 2);
      return Response.json({ id: "after-setup" });
    },
  });
  const response = await working(
    request(
      { action: "retry-email", request_id: s.request_id },
      { authorization: "Bearer admin-token" },
    ),
  );
  assert.equal((await response.json()).notification, "sent");
});
test("invalid payloads, unapproved origins and oversize bodies never save", async () => {
  const handler = createHandler({ db: client, env });
  assert.equal(
    (await handler(request({ ...submission(), answer: {} }))).status,
    400,
  );
  assert.equal(
    (await handler(request(submission(), { origin: "https://attacker.test" })))
      .status,
    403,
  );
  assert.equal(
    (await handler(request({ text: "x".repeat(21000) }))).status,
    413,
  );
  assert.equal(
    (await handler(new Request("https://edge.test", { method: "GET" }))).status,
    405,
  );
  const response = await handler(
    new Request("https://edge.test", {
      method: "OPTIONS",
      headers: { origin: "https://wedding.test" },
    }),
  );
  assert.equal(response.status, 204);
  assert.equal(
    response.headers.get("access-control-allow-origin"),
    "https://wedding.test",
  );
});
test("test mode sends only to EMAIL_TO and refuses queued production recipients", async () => {
  const testEnv = {
    ...env,
    EMAIL_TEST_MODE: "true",
    EMAIL_FROM: "onboarding@resend.dev",
    EMAIL_TO: "owner@example.com",
  };
  let calls = 0;
  const handler = createHandler({
    db: client,
    env: testEnv,
    fetcher: async (_url, options) => {
      const mail = JSON.parse(options.body);
      assert.deepEqual(mail.to, ["owner@example.com"]);
      assert.equal(mail.from, "onboarding@resend.dev");
      calls++;
      return Response.json({ id: "test-mode-message" });
    },
  });
  assert.equal(
    (await (await handler(request(submission()))).json()).notification,
    "sent",
  );
  const prior = submission();
  await save(prior);
  const retry = await handler(
    request(
      { action: "retry-email", request_id: prior.request_id },
      { authorization: "Bearer admin-token" },
    ),
  );
  assert.equal((await retry.json()).notification, "failed");
  assert.equal(calls, 1);
  const missing = createHandler({
    db: client,
    env: { ...testEnv, EMAIL_TO: "" },
    fetcher: async () => {
      throw new Error("must not send");
    },
  });
  const response = await missing(request(submission()));
  assert.deepEqual(await response.json(), {
    saved: true,
    notification: "failed",
  });
});

test.after(async () => {
  await db.close();
});
