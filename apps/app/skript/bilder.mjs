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
  /* Samma vägg med skorna på plats, som bild av Skohyllan. */
  ["hyllan-fylld", 1290, 78, { x: 0.2208, y: 0.06, b: 0.4332, h: 0.77 }],
  /* Ett av planen, för den enda skon i Dagens skor. */
  ["hyllplan", 1200, 80, { x: 0.2229, y: 0.075, b: 0.2342, h: 0.289 }, "hyllan"],
  /* Skor utan foto får stå i sin kartong. */
  ["kartong-fri", 900, 84],
  ["provrunda", 1290, 82, { x: 0.33, y: 0.12, b: 0.6, h: 0.86 }],
  ["paket", 1290, 80, { x: 0.33, y: 0.2, b: 0.56, h: 0.797 }],
  ["studio", 1440, 78, { x: 0.18, y: 0, b: 0.72, h: 1 }],
  /* Tillfällena på startsidan och i Hjälp mig välja: dansen, kontoret, skogen, bryggan och golvet hemma. */
  ["dans", 1290, 78, { x: 0.42, y: 0.1, b: 0.56, h: 0.88 }],
  ["kontor", 1290, 78, { x: 0.4, y: 0.12, b: 0.58, h: 0.88 }],
  ["trapp-par", 1080, 78, { x: 0.36, y: 0.1, b: 0.62, h: 0.85 }],
  ["borta", 1080, 78, { x: 0.34, y: 0.12, b: 0.62, h: 0.85 }],
  ["vals-par", 1080, 78, { x: 0.36, y: 0.12, b: 0.62, h: 0.85 }],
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
  ["skovagg-telefon", 1440, 82],
  /* Byxorna i Matcha är vita. Färgen och vecken läggs på i komponenter/Byxor.tsx. */
  ...sneakers.map((n) => [`matcha-${n}`, 1290, 82, undefined, `matcha-${n}-telefon`]),
  ["verkstad", 1290, 78, { x: 0.1, y: 0.42, b: 0.52, h: 0.56 }],
];

const writeWebp = (bild, namn, quality) => sharp(bild).webp({ quality, alphaQuality: 88, effort: 5 }).toFile(`${till}${namn}.webp`);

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
/* Byxans form, som färgas i appen, och vecken som genomskinliga skuggor ovanpå. Tillsammans ger de samma färg som multiply på sajten, men fungerar i alla telefoner. */
{
  const S = 1290;
  const lag = async (namn, kanal) => writeWebp(await sharp({ create: { width: S, height: S, channels: 3, background: kanal.farg } }).joinChannel(kanal.alfa, { raw: { width: S, height: S, channels: 1 } }).png().toBuffer(), namn, 86);
  const gra = (f) => sharp(`${fran}${f}.webp`).resize(S, S).toColourspace("b-w").extractChannel(0).raw().toBuffer();
  const [mask, foto] = await Promise.all([gra("matcha-mask-telefon"), gra("matcha-omvag-telefon")]);
  const form = Buffer.from(mask.map((v) => 255 - v));
  await lag("matcha-byxor", { farg: "#ffffff", alfa: form });
  await lag("matcha-veck", { farg: "#000000", alfa: Buffer.from(form.map((v, i) => Math.round((v * (255 - foto[i])) / 255))) });
}
/* Tygprovet på samma sätt: formen med klippt kant, och väven ovanpå. */
{
  const [b, h, nx, ny] = [280, 200, 16, 11];
  const kant = [];
  for (let i = 0; i < nx * 2; i++) kant.push([(i / (nx * 2)) * b, i % 2 ? 0 : 9]);
  for (let i = 0; i < ny * 2; i++) kant.push([b - (i % 2 ? 0 : 9), (i / (ny * 2)) * h]);
  for (let i = 0; i < nx * 2; i++) kant.push([b - (i / (nx * 2)) * b, h - (i % 2 ? 0 : 9)]);
  for (let i = 0; i < ny * 2; i++) kant.push([i % 2 ? 0 : 9, h - (i / (ny * 2)) * h]);
  const form = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${b}" height="${h}"><polygon points="${kant.map((p) => p.join(",")).join(" ")}" fill="#fff"/></svg>`)).png().toBuffer();
  await writeWebp(form, "tyg-form", 90);
  const alfa = await sharp(form).extractChannel(3).raw().toBuffer();
  const vav = await sharp(`${fran}tyg.webp`).resize(b, h).toColourspace("b-w").extractChannel(0).raw().toBuffer();
  await writeWebp(await sharp({ create: { width: b, height: h, channels: 3, background: "#000000" } }).joinChannel(Buffer.from(alfa.map((v, i) => Math.round((v * (255 - vav[i])) / 255))), { raw: { width: b, height: h, channels: 1 } }).png().toBuffer(), "tyg-vav", 90);
}
let summa = 0;
for (const f of await readdir(till)) summa += (await stat(till + f)).size;
console.log(`${jobb.length} bilder, ${(summa / 1e6).toFixed(1)} MB`);
