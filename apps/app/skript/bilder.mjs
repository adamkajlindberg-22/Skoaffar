/* Gör appens mindre kopior av sajtens bilder. Kör: npm run bilder. Kräver att rotens beroenden är installerade (sharp). */
import { mkdir, readdir, rm, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const fran = fileURLToPath(new URL("../../webb/public/bilder/", import.meta.url));
const till = fileURLToPath(new URL("../assets/bilder/", import.meta.url));

const kort = ["omvag", "kvarter", "backe", "torg", "sent", "trapp", "vals", "kaj"];
/** Skorna från skoväggen. De har ett foto och en friställd bild, men inga närbilder. */
const vagg = ["alle", "station", "pol", "stig", "grus", "varv", "foaje", "mote", "premiar", "brygga", "sondag"];
const sneakers = ["omvag", "kvarter", "sent", "kaj"];

/** [namn, bredd, kvalitet, utsnitt ur originalet i andelar, originalets namn om det är ett annat] */
const jobb = [
  ...[...kort, ...vagg].map((n) => [n, 1080, 80]),
  /* Samma bild till rader och halva kort. Telefonen slipper packa upp fyra gånger fler bildpunkter än som får plats. */
  ...[...kort, ...vagg].map((n) => [`${n}-liten`, 600, 80, undefined, n]),
  ...[...kort, ...vagg].map((n) => [`${n}-fri`, 1000, 84]),
  /* Ballerinan från sidan, till raden med sorter. */
  ["ballerina-fri", 480, 84],
  /* Paret dag och röntgen måste ha exakt samma storlek, annars glider bilderna isär under lampan. */
  ...sneakers.map((n) => [`${n}-dag`, 1290, 80]),
  ["omvag-rontgen", 1290, 80],
  ...[...vagg, "ballerina"].map((n) => [`${n}-rontgen`, 1080, 82]),
  ...["torg", "vals"].map((n) => [`${n}-dag`, 1080, 80]),
  /* Skon på nära håll, tre bilder av varje. */
  ...kort.flatMap((n) => [1, 2, 3].map((i) => [`${n}-nara-${i}`, 960, 78])),
  ["hero-dag-mobil", 1290, 80, { x: 0, y: 0.18, b: 1, h: 0.82 }],
  ["hero-rontgen-mobil", 1290, 80, { x: 0, y: 0.18, b: 1, h: 0.82 }],
  ...["sko", "kanga", "stovel", "gummistovel", "loafer", "finsko", "ballerina", "pump", "lopsko", "sandal", "toffla"].map((n) => [`ovan-${n}`, 1400, 80]),
  ["ovan-fot", 1400, 84],
  ["regn", 1290, 78, { x: 0.21875, y: 0, b: 0.5625, h: 1 }],
  ["hyllan", 1440, 78, { x: 0.05, y: 0, b: 0.9, h: 1 }],
  /* Tre hyllplan med två skor på varje, som väggen ser ut i en stående telefon. Måtten står i komponenter/Vagg.tsx. */
  ["hyllvagg", 1290, 80, { x: 0.2208, y: 0.075, b: 0.4332, h: 0.925 }, "hyllan"],
  /* Ett av planen, för den enda skon i Dagens skor. */
  ["hyllplan", 1200, 80, { x: 0.2229, y: 0.075, b: 0.2342, h: 0.289 }, "hyllan"],
  /* Skor utan foto får stå i sin kartong. */
  ["kartong-fri", 900, 84],
  ["provrunda", 1290, 82, { x: 0.33, y: 0.12, b: 0.6, h: 0.86 }],
  ["paket", 1290, 80, { x: 0.33, y: 0.2, b: 0.56, h: 0.797 }],
  ["studio", 1440, 78, { x: 0.18, y: 0, b: 0.72, h: 1 }],
  ["fotpass", 1440, 78, { x: 0.4, y: 0, b: 0.6, h: 1 }],
  /* Gatan bredvid skorna, där korten ligger, och de två paren som möts. */
  ["svep-gata", 1000, 72, { x: 0.24, y: 0, b: 0.28, h: 1 }, "svep"],
  /* Fyra platser att ställa skon på i Studion, i en kvadrat runt det ställe där den får plats. */
  ...Object.entries({ kullersten: 0.21875, sno: 0.17875, tra: 0.21875, trappa: 0.15875 }).map(([n, x]) => [`plats-${n}`, 1290, 74, { x, y: 0, b: 0.5625, h: 1 }]),
  ["svep-tva", 1290, 78, { x: 0.45, y: 0.08, b: 0.44, h: 0.74 }, "svep"],
  /* Den osnörda skon. Snöret ligger som egna lager i assets/snorning, se snorning.mjs. Måtten står i komponenter/Snorbild.tsx. */
  ["snorning", 1769, 78, { x: 46 / 3584, y: 1240 / 4800, b: 3538 / 3584, h: 2480 / 4800 }],
  /* Bänken och resväskan. Var skorna står räknas ut i komponenter/Bank.tsx. */
  ["packa", 1440, 80, { x: 0.185, y: 0.14, b: 0.76, h: 0.8 }],
  /* Disken i butiken, överst i Fråga, och händerna som borstar skon, överst i Skovård. */
  ["disk", 1290, 80, { x: 0.075, y: 0.3, b: 0.9, h: 0.66 }],
  ["skovard", 1290, 80, { x: 0.33, y: 0.21, b: 0.67, h: 0.69 }],
  /* Arbetsbordet i verkstaden, med skon och verktygen. */
  /* Skoväggen med alla sorter. Var varje sort står finns i paket/shopify/src/sorter.ts. */
  ["skovagg", 2400, 78],
  ["verkstad", 1290, 78, { x: 0.1, y: 0.42, b: 0.52, h: 0.56 }],
];

await rm(till, { recursive: true, force: true });
await mkdir(till, { recursive: true });
for (const [namn, bredd, quality, ut, kalla = namn] of jobb) {
  let bild = sharp(`${fran}${kalla}.webp`);
  if (ut) {
    const { width, height } = await bild.metadata();
    bild = bild.extract({ left: Math.round(ut.x * width), top: Math.round(ut.y * height), width: Math.round(ut.b * width), height: Math.round(ut.h * height) });
  }
  await bild.resize({ width: bredd, withoutEnlargement: true }).webp({ quality, alphaQuality: 90, effort: 5 }).toFile(`${till}${namn}.webp`);
}
let summa = 0;
for (const f of await readdir(till)) summa += (await stat(till + f)).size;
console.log(`${jobb.length} bilder, ${(summa / 1e6).toFixed(1)} MB`);
