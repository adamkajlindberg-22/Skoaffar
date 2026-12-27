/**
 * Skär ut miljöerna för telefon: node skript/telefon.mjs
 *
 * En telefon på höjden visar bara en del av ett liggande foto. Utsnittet är hela fotots höjd, nedskalat till 2160 punkter,
 * runt samma fokus som sidan använder. Bilden blir lika skarp men väger en tredjedel. Kör om när en miljö byts.
 */
import sharp from "sharp";
import { miljoer } from "../src/lib/miljoer.ts";

const mapp = new URL("../public/bilder/", import.meta.url).pathname;
const klara = new Set();
for (const [namn, m] of Object.entries(miljoer)) {
  const fil = m.fil ?? namn;
  if (m.mobil || klara.has(fil)) continue;
  klara.add(fil);
  const bild = sharp(`${mapp}${fil}.webp`);
  const { width, height } = await bild.metadata();
  /* Samma räkning som object-position gör, så att filmen ligger exakt på bilden. */
  const left = Math.round((width - height) * m.fokus[0] / 100);
  const { size } = await bild.extract({ left, top: 0, width: height, height }).resize(2160, 2160).webp({ quality: 92, effort: 6 }).toFile(`${mapp}${fil}-telefon.webp`);
  console.log(`${fil}-telefon.webp 2160x2160 ${Math.round(size / 1024)} kB`);
}
