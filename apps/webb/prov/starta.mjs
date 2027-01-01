/**
 * Provbutiken: sajten så som den blir med riktiga nycklar och 240 leverantörsskor, fast allt utanför är på låtsas.
 *
 *   npm run prov            bygger och startar på http://localhost:3105
 *   npm run prov -- bygg    bygger bara
 *   npm run prov -- start   startar det som redan är byggt
 *
 * KARDUA_PROVANTAL=3 ger en butik med tre skor, och 0 en tom. Bygg om när antalet ändras.
 */
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const har = fileURLToPath(new URL("..", import.meta.url));
const PORT = process.env.KARDUA_PROVPORT ?? "3105";
const TJANST = `http://localhost:${process.env.KARDUA_TJANSTPORT ?? "3106"}`;
export const miljo = {
  ...process.env, KARDUA_BYGGMAPP: process.env.KARDUA_BYGGMAPP ?? ".next-prov", KARDUA_TJANSTER: TJANST,
  KARDUA_ADRESS: `http://localhost:${PORT}`, KARDUA_OPPEN: process.env.KARDUA_OPPEN ?? "1", KARDUA_HEMLIGHET: "prov".repeat(12),
  KARDUA_BOLAG: "Provbolaget AB", KARDUA_ORGNR: "559000-0000", KARDUA_POSTADRESS: "Provgatan 1, 111 11 Stockholm", KARDUA_KUNDMEJL: "hej@prov.invalid", KARDUA_TELEFON: "08-000 00 00",
  SHOPIFY_DOMAN: "prov.myshopify.com", SHOPIFY_STOREFRONT_PRIVAT: "prov", SHOPIFY_KUNDKLIENT: "prov-klient", SHOPIFY_KUNDHEMLIGHET: "", SHOPIFY_WEBHOOKHEMLIGHET: "prov-webhook",
  SUPABASE_URL: `${TJANST}/supabase`, SUPABASE_HEMLIG_NYCKEL: "prov", ANTHROPIC_API_KEY: "prov", FASHN_API_KEY: "prov", FAL_KEY: "prov",
  RESEND_API_KEY: "prov", KARDUA_AVSANDARE: "Kardua <hej@prov.invalid>", KARDUA_VADERKONTAKT: "prov/1.0 hej@prov.invalid",
  KARDUA_FRAGETAK: "1000", KARDUA_STUDIOTAK: "200", KARDUA_WEBP: "1", NEXT_TELEMETRY_DISABLED: "1",
};
const vad = process.argv[2] ?? "allt";
const next = fileURLToPath(new URL("../../../node_modules/next/dist/bin/next", import.meta.url));
const led = { ...miljo, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import ${new URL("./led-om.mjs", import.meta.url).href}` };
const vaken = () => fetch(`${TJANST}/styr`).then((r) => r.ok, () => false);

let tjanster = null;
if (!(await vaken())) {
  tjanster = spawn(process.execPath, ["prov/tjanster.mjs"], { cwd: har, env: miljo, stdio: "inherit" });
  for (let i = 0; i < 60 && !(await vaken()); i++) await new Promise((k) => setTimeout(k, 250));
}
let kod = 0;
if (vad !== "start") kod = spawnSync(process.execPath, [next, "build"], { cwd: har, env: led, stdio: "inherit" }).status ?? 1;
if (kod || vad === "bygg") { tjanster?.kill(); process.exit(kod); }
const sajt = spawn(process.execPath, [next, "start", "-p", PORT], { cwd: har, env: led, stdio: "inherit" });
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { sajt.kill(); tjanster?.kill(); process.exit(0); });
sajt.on("exit", (k) => { tjanster?.kill(); process.exit(k ?? 0); });
