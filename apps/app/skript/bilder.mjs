/* Gör appens mindre kopior av sajtens bilder. Kör: npm run bilder. Kräver att rotens beroenden är installerade (sharp). */
import { mkdir, readdir, rm, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const fran = fileURLToPath(new URL("../../webb/public/bilder/", import.meta.url));
const till = fileURLToPath(new URL("../assets/bilder/", import.meta.url));

const kort = ["omvag", "kvarter", "backe", "torg", "sent", "trapp", "vals", "kaj"];
const sneakers = ["omvag", "kvarter", "sent", "kaj"];

/** [namn, bredd, kvalitet, utsnitt ur originalet i andelar] */
const jobb = [
  ...kort.map((n) => [n, 1080, 80]),
  ...kort.map((n) => [`${n}-fri`, 700, 84]),
  /* Paret dag och röntgen måste ha exakt samma storlek, annars glider bilderna isär under lampan. */
  ...sneakers.map((n) => [`${n}-dag`, 1290, 80]),
  ["omvag-rontgen", 1290, 80],
  ["hero-dag-mobil", 1290, 80, { x: 0, y: 0.18, b: 1, h: 0.82 }],
  ["hero-rontgen-mobil", 1290, 80, { x: 0, y: 0.18, b: 1, h: 0.82 }],
  ["ovan-sko", 1400, 84],
  ["ovan-fot", 1400, 84],
  ["regn", 1290, 78],
  ["hyllan", 1440, 78, { x: 0.05, y: 0, b: 0.9, h: 1 }],
  ["studio", 1440, 78, { x: 0.18, y: 0, b: 0.72, h: 1 }],
  ["fotpass", 1440, 78, { x: 0.4, y: 0, b: 0.6, h: 1 }],
];

await rm(till, { recursive: true, force: true });
await mkdir(till, { recursive: true });
for (const [namn, bredd, quality, ut] of jobb) {
  let bild = sharp(`${fran}${namn}.webp`);
  if (ut) {
    const { width, height } = await bild.metadata();
    bild = bild.extract({ left: Math.round(ut.x * width), top: Math.round(ut.y * height), width: Math.round(ut.b * width), height: Math.round(ut.h * height) });
  }
  await bild.resize({ width: bredd, withoutEnlargement: true }).webp({ quality, alphaQuality: 90, effort: 5 }).toFile(`${till}${namn}.webp`);
}
let summa = 0;
for (const f of await readdir(till)) summa += (await stat(till + f)).size;
console.log(`${jobb.length} bilder, ${(summa / 1e6).toFixed(1)} MB`);
