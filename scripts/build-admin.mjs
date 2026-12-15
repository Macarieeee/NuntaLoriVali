import { readFile, writeFile, mkdir } from "node:fs/promises";
import { CALENDAR_ICS } from "../src/calendar.js";
await writeFile("dist/nunta-loredana-valentin.ics", CALENDAR_ICS);
const html = await readFile("dist/index.html", "utf8");
await mkdir("dist/admin", { recursive: true });
await writeFile("dist/admin/index.html", html);
// Hosts with SPA rewrites use /admin; the physical page also supports /admin/.
await writeFile(
  "dist/_redirects",
  "/admin /admin/index.html 200\n/admin/* /admin/index.html 200\n",
);
console.log("Dashboard: dist/admin/index.html");
