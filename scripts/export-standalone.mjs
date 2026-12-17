import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { CALENDAR_ICS, CALENDAR_DOWNLOAD } from "../src/calendar.js";

const root = resolve(import.meta.dirname, "..");
const assets = await readdir(resolve(root, "dist/assets"));
const js = assets.filter((name) => name.endsWith(".js"));
const css = assets.filter((name) => name.endsWith(".css"));
if (js.length !== 1 || css.length !== 1)
  throw new Error("Exportul necesită un singur bundle JS și CSS.");
let script = await readFile(resolve(root, "dist/assets", js[0]), "utf8");
script = script.replaceAll((process.env.VITE_BASE_PATH || "/") + "nunta-loredana-valentin.ics", CALENDAR_DOWNLOAD);
let styles = await readFile(resolve(root, "dist/assets", css[0]), "utf8");
const fontRoot = resolve(root, "public/fonts/eyesome");
let fontStyles = await readFile(resolve(fontRoot, "MyWebfontsKit.css"), "utf8");
for (const match of [...fontStyles.matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)]) {
  const bytes = await readFile(resolve(fontRoot, match[1]));
  const type = match[1].endsWith(".woff2") ? "woff2" : "woff";
  fontStyles = fontStyles.replaceAll(match[0], `url(data:font/${type};base64,${bytes.toString("base64")})`);
}
styles += "\n" + fontStyles;
for (const name of ["tl.webp", "tr.webp", "bl.webp", "br.webp", "couple-left-original.jpg", "couple-center-original.jpg", "couple-right-original.jpg"]) {
  const image = await readFile(resolve(root, "public/img", name));
  const mime = name.endsWith(".jpg") ? "image/jpeg" : name.endsWith(".png") ? "image/png" : "image/webp";
  script = script.replaceAll(
    (process.env.VITE_BASE_PATH || "/") + "img/" + name,
    "data:" + mime + ";base64," + image.toString("base64"),
  );
  script = script.replaceAll(
    "img/" + name,
    "data:" + mime + ";base64," + image.toString("base64"),
  );
}
// Inline script content must never terminate its own HTML element.
script = script.replace(/<\/script/gi, "<\\/script");
await mkdir(resolve(root, "release"), { recursive: true });
await writeFile(
  resolve(root, "release/invitatie.html"),
  `<!doctype html>
<html lang="ro"><head><meta charset="UTF-8"><meta name="color-scheme" content="only light"><meta name="theme-color" content="#ffffff"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Loredana &amp; Valentin</title><link rel="icon" href="data:,"><style>${styles}</style></head><body><div id="root"></div><script type="module">${script}</script></body></html>`,
  "utf8",
);
await writeFile(
  resolve(root, "release/nunta-loredana-valentin.ics"),
  CALENDAR_ICS,
);
console.log(
  "Export: release/invitatie.html și calendar .ics; dashboard local la #/admin",
);
