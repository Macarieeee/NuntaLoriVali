import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
let server;
if (!process.env.TEST_BASE_URL) {
  process.env.VITE_SUPABASE_URL = "https://wedding-test.supabase.co";
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
  const { createServer } = await import("vite");
  server = await createServer({
    server: { host: "127.0.0.1", port: 5181, strictPort: true },
  });
  await server.listen();
}
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:5181";
let browser;
try {
  browser = await chromium.launch({
    channel:
      process.env.TEST_BROWSER ||
      (process.platform === "win32" ? "msedge" : undefined),
    headless: true,
  });
  const context = await browser.newContext(),
    page = await context.newPage({ viewport: { width: 1440, height: 1000 } }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const id = "11111111-1111-4111-8111-111111111111";
  const jwt = [
    { alg: "HS256", typ: "JWT" },
    {
      sub: id,
      aud: "authenticated",
      role: "authenticated",
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    "test",
  ]
    .map((v) =>
      Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString(
        "base64url",
      ),
    )
    .join(".");
  const user = {
    id,
    email: "mire@example.com",
    aud: "authenticated",
    role: "authenticated",
    app_metadata: { provider: "email" },
    user_metadata: {},
    created_at: new Date().toISOString(),
  };
  const rows = Array.from({ length: 1003 }, (_, i) => ({
    id: String(i + 1).padStart(8, "0") + "-1111-4111-8111-111111111111",
    last_request_id: id,
    updated_at: "2026-12-15T10:00:00Z",
    nume: i === 0 ? "Ștefan Popescu" : "Invitat " + i,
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
    meniuri: "Normal; Vegetarian",
    cazare: "Da",
    pers_cazare: 3,
    detalii: "Alergie la nuci",
    mesaj: "<img src=x onerror=alert(1)>",
    notification_status: "failed",
  }));
  let restPages = 0,
    submissions = [],
    failSave = true,
    isAdmin = true;
  await context.route("https://wedding-test.supabase.co/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    const json = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify(data),
      });
    if (url.pathname.includes("/auth/v1/token")) {
      if (req.postDataJSON().password === "wrong")
        return json(
          { error: "invalid_grant", error_description: "invalid credentials" },
          400,
        );
      return json({
        access_token: jwt,
        refresh_token: "refresh-test",
        token_type: "bearer",
        expires_in: 3600,
        user,
      });
    }
    if (url.pathname.includes("/auth/v1/logout")) return json({});
    if (url.pathname.includes("/auth/v1/user")) return json(user);
    if (url.pathname.includes("/rest/v1/wedding_admins"))
      return json(isAdmin ? { user_id: id } : null);
    if (url.pathname.includes("/rest/v1/rsvps")) {
      restPages++;
      const cursor = (url.searchParams.get("id") || "").replace("gt.", "");
      return json(rows.filter((r) => !cursor || r.id > cursor).slice(0, 500));
    }
    if (url.pathname.includes("/functions/v1/rsvp")) {
      const body = req.postDataJSON();
      if (body.action === "retry-email") return json({ notification: "sent" });
      submissions.push(body);
      if (failSave)
        return json(
          { error: "Răspunsul nu a putut fi salvat. Încearcă din nou." },
          503,
        );
      return json({ saved: true, notification: "failed" });
    }
    throw new Error("Unmocked endpoint " + url.pathname);
  });
  await page.goto(base + "/admin");
  await page.getByLabel("E-mail", { exact: true }).fill("mire@example.com");
  await page.getByLabel("Parolă", { exact: true }).fill("wrong");
  await page.getByRole("button", { name: "Intră în dashboard" }).click();
  await page.getByText("Autentificare nereușită.", { exact: false }).waitFor();
  await page.getByLabel("Parolă", { exact: true }).fill("correct");
  await page.getByRole("button", { name: "Intră în dashboard" }).click();
  await page.getByText("1003 din 1003 răspunsuri").waitFor();
  assert.ok(restPages >= 4);
  assert.equal(await page.locator("tbody tr").count(), 25);
  await page.getByRole("button", { name: "Înainte →" }).click();
  await page.getByText("Pagina 2 din 41").waitFor();
  await page.getByLabel("Caută în răspunsuri").fill("stefan");
  await page.getByText("1 din 1003 răspunsuri").waitFor();
  await page.getByText("Vezi detalii", { exact: true }).click();
  assert.ok(
    (await page.locator("tbody").textContent()).includes("Alergie la nuci"),
  );
  assert.equal(await page.locator("tbody img").count(), 0);
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Exportă rezultatele (.xlsx)", exact: true })
    .click();
  assert.match((await download).suggestedFilename(), /filtrate.*xlsx/);
  await mkdir("output", { recursive: true });
  await page.screenshot({
    path: "output/supabase-admin-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Resetează filtrele" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "output/supabase-admin-mobile.png",
    fullPage: true,
  });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.getByRole("button", { name: "Deconectare" }).click();
  await page.getByRole("button", { name: "Intră în dashboard" }).waitFor();
  assert.equal(await page.locator("tbody tr").count(), 0);
  isAdmin = false;
  await page.getByLabel("E-mail", { exact: true }).fill("outsider@example.com");
  await page.getByLabel("Parolă", { exact: true }).fill("correct");
  await page.getByRole("button", { name: "Intră în dashboard" }).click();
  await page
    .getByText("Contul tău nu are acces la lista invitaților.")
    .waitFor();
  assert.equal(await page.locator("tbody tr").count(), 0);
  await page.getByRole("button", { name: "Deconectare" }).click();
  await page.goto(base + "/");
  await page.locator("#f-name").fill("Test Invitat");
  await page.locator("#vine-nu").check({ force: true });
  await page.locator("#send").click();
  const alert = page.locator("#f-error");
  await alert.getByText("Nu am putut confirma salvarea", { exact: false }).waitFor();
  assert.equal(await alert.locator('a[href^="tel:"]').count(), 5);
  assert.equal(await alert.getByText("Valentin – 0733 314 306").getAttribute("href"), "tel:+40733314306");
  assert.equal(await page.locator("#thanks").isVisible(), false);
  failSave = false;
  await page.locator("#send").click();
  await page.locator("#thanks").waitFor({ state: "visible" });
  assert.match(await page.locator("#thanks-text").textContent(), /a fost salvat/);
  assert.equal(submissions.length, 2);
  assert.equal(submissions[0].request_id, submissions[1].request_id);
  assert.equal(submissions[1].answer.total, 0);
  await page.locator("#edit").click();
  await page.locator("#vine-da").check({ force: true });
  await page.locator("#send").click();
  await page.locator("#thanks").waitFor({ state: "visible" });
  assert.equal(submissions.at(-1).id, submissions[0].id);
  assert.notEqual(submissions.at(-1).request_id, submissions[0].request_id);
  assert.equal(submissions.at(-1).answer.total, 1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: auth, denied role, 1003 records, pagination, filters, XLSX download, escaped details, mobile layout, logout, save failure, idempotent retry, response editing.",
  );
} finally {
  await browser?.close();
  await server?.close();
}
