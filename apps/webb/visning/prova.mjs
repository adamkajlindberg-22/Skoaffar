/**
 * Öppnar den färdiga länkversionen i en riktig webbläsare, innan den läggs ut på GitHub Pages.
 * Att den går att bygga säger inte att den går att öppna: en serverdel för mycket, och alla sidor blir vita.
 * Den utlagda sidan provas på samma sätt: node visning/prova.mjs https://adressen/till/sidan/
 */
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "@playwright/test";

const rot = fileURLToPath(new URL("../.visning/", import.meta.url));
const sorter = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".mp4": "video/mp4", ".glb": "model/gltf-binary", ".json": "application/json" };
/* Sidan ligger i en mapp på sin adress, precis som på GitHub Pages. */
const server = createServer((q, s) => {
  const fil = join(rot, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/^\/Skoaffar\//, "") || "index.html");
  if (!q.url.startsWith("/Skoaffar/") || !fil.startsWith(rot) || !existsSync(fil) || statSync(fil).isDirectory()) return s.writeHead(404).end();
  const storlek = statSync(fil).size, typ = { "content-type": sorter[extname(fil)] ?? "application/octet-stream", "accept-ranges": "bytes" };
  const del = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? "");
  if (!del) { s.writeHead(200, { ...typ, "content-length": storlek }); return createReadStream(fil).pipe(s); }
  const fran = Number(del[1]), till = del[2] ? Math.min(Number(del[2]), storlek - 1) : storlek - 1;
  s.writeHead(206, { ...typ, "content-range": `bytes ${fran}-${till}/${storlek}`, "content-length": till - fran + 1 });
  createReadStream(fil, { start: fran, end: till }).pipe(s);
});
const ute = process.argv[2];
if (!ute) await new Promise((klar) => server.listen(0, klar));
const adress = ute ?? `http://localhost:${server.address().port}/Skoaffar/`;

/* Alla sidor i start.tsx, och några som behöver en sko, en sort, en guide eller det andra språket. */
const egna = [...readFileSync(new URL("start.tsx", import.meta.url), "utf8").matchAll(/^ {2}"\/([a-z-]*)": /gm)].map((m) => m[1] || "start");
const sidor = [...egna, "skor-sneakers", "skor-sneakers-omvag", "skor-kangor-backe", "guider-regn-och-slask", "finns-inte", "en", "en-shoes", "en-shoes-sneakers-omvag", "en-match", "en-tools", "en-guides-regn-och-slask"];
if (egna.length < 25) throw new Error(`Hittade bara ${egna.length} sidor i start.tsx`);

const webb = await chromium.launch();
const fel = [];
/** En ny flik som skriver upp allt som går fel. */
async function flik(val) {
  const c = await webb.newContext({ locale: "sv-SE", reducedMotion: "reduce", ...val });
  const p = await c.newPage(), nya = [];
  p.on("pageerror", (e) => nya.push(`kraschar: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && nya.push(m.text()));
  p.on("response", (s) => s.status() >= 400 && nya.push(`${s.status()} ${s.url()}`));
  return { p, nya, stang: () => c.close() };
}
async function oppna(namn, val) {
  const { p, nya, stang } = await flik(val);
  await p.goto(`${adress}#${namn}`);
  await p.waitForSelector("main h1, main h2", { timeout: 15_000 }).catch(() => nya.push("ingen rubrik, sidan är tom"));
  await p.waitForTimeout(300);
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) nya.push("bredare än skärmen");
  if (namn !== "finns-inte" && (await p.getByText("Här tar vägen slut").count())) nya.push("sidan finns inte");
  for (const f of new Set(nya)) fel.push(`#${namn}: ${f.slice(0, 300)}`);
  await stang();
}
/** Det viktigaste en besökare gör. */
async function handla() {
  const { p, nya, stang } = await flik(devices["Pixel 7"]);
  await p.goto(`${adress}#skor-sneakers-omvag`);
  await p.getByRole("radio", { name: "42", exact: true }).first().click({ timeout: 15_000 });
  await p.getByRole("button", { name: "Lägg 42 i varukorgen" }).first().click({ timeout: 15_000 });
  await p.waitForTimeout(800);
  await p.goto(`${adress}#varukorg`);
  await p.locator("main").getByText("Omväg").first().waitFor({ timeout: 10_000 });
  for (const f of new Set(nya)) fel.push(`köpet: ${f.slice(0, 300)}`);
  await stang();
}

/** Flikens ikon, hemskärmens ikon och bilden i ett delat meddelande. */
async function ikoner() {
  const hamta = async (vag) => { const s = await fetch(new URL(vag, adress)); if (!s.ok) fel.push(`ikon: ${s.status} ${vag}`); return s; };
  const html = await (await hamta("./")).text();
  const lankar = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon|manifest)" href="([^"]+)"/g)].map((m) => m[1]);
  /* Länken på claude.ai har bara flikens ikon. Den på GitHub Pages har alla. */
  if (!html.includes('rel="manifest"')) return;
  if (lankar.length !== 4) fel.push(`ikon: ${lankar.length} länkar i stället för 4`);
  await Promise.all([...lankar, "./delning.jpg"].map(hamta));
  await Promise.all((await (await hamta("./kardua.webmanifest")).json()).icons.map((i) => hamta(i.src)));
}

const ko = sidor.flatMap((s) => [() => oppna(s, { viewport: { width: 1440, height: 900 } }), () => oppna(s, devices["Pixel 7"])]);
ko.push(() => handla().catch((e) => fel.push(`köpet: ${e.message.slice(0, 300)}`)));
ko.push(() => ikoner().catch((e) => fel.push(`ikon: ${e.message.slice(0, 300)}`)));
/* Är versionen trasig är alla sidor det. Då räcker några för att veta varför. */
const NOG = 8;
await Promise.all(Array.from({ length: 4 }, async () => { for (let gor = ko.shift(); gor && fel.length < NOG; gor = ko.shift()) await gor(); }));
await webb.close();
if (!ute) server.close();
if (fel.length) { console.error(`${fel.length} fel i länkversionen:\n${fel.slice(0, 40).join("\n")}`); process.exit(1); }
console.log(`Länkversionen fungerar: ${sidor.length} sidor i dator och telefon, och ett par i varukorgen.`);
