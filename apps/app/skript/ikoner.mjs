/* Ritar appikon, startbild och aviseringssymbol ur k-märket i @kardua/design. Kör: npm run ikoner. */
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const till = fileURLToPath(new URL("../assets/ikoner/", import.meta.url));
const kalla = await readFile(new URL("../../../paket/design/src/banor.ts", import.meta.url), "utf8");
const stil = await readFile(new URL("../../../paket/design/src/index.ts", import.meta.url), "utf8");
/* Paketet är TypeScript, så kurvorna läses ur källtexten i stället för att importeras. */
const stam = kalla.match(/kmarke = \{[^}]*?stam: "([^"]+)"/)[1];
const snore = kalla.match(/ordmarke = \{[^}]*?snore: "([^"]+)"/)[1];
const farg = (n) => stil.match(new RegExp(`${n}: "(#[0-9A-F]{6})"`))[1];

const marke = ({ sida, andel, stamfarg, snorfarg, botten }) => {
  const h = sida * andel;
  const b = (h * 334.8) / 364.5;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${sida}" height="${sida}">${botten ? `<rect width="100%" height="100%" fill="${botten}"/>` : ""}<svg x="${(sida - b) / 2}" y="${(sida - h) / 2}" width="${b}" height="${h}" viewBox="0 0 334.8 364.5"><path d="${stam}" fill="${stamfarg}"/><path d="${snore}" fill="${snorfarg}"/></svg></svg>`);
};
const natt = farg("natt"), patio = farg("patio"), kalk = farg("kalk");

await mkdir(till, { recursive: true });
await sharp(marke({ sida: 1024, andel: 0.56, stamfarg: natt, snorfarg: patio, botten: kalk })).flatten({ background: kalk }).png().toFile(`${till}ikon.png`);
/* Android beskär ikonen till en cirkel, så märket ligger innanför de mittersta två tredjedelarna. */
await sharp(marke({ sida: 1024, andel: 0.36, stamfarg: natt, snorfarg: patio })).png().toFile(`${till}android-fram.png`);
await sharp(marke({ sida: 1024, andel: 0.36, stamfarg: "#ffffff", snorfarg: "#ffffff" })).png().toFile(`${till}android-enfargad.png`);
await sharp(marke({ sida: 512, andel: 0.9, stamfarg: natt, snorfarg: patio })).png().toFile(`${till}start.png`);
await sharp(marke({ sida: 96, andel: 0.8, stamfarg: "#ffffff", snorfarg: "#ffffff" })).png().toFile(`${till}avisering.png`);
await sharp(marke({ sida: 48, andel: 0.86, stamfarg: natt, snorfarg: patio, botten: kalk })).png().toFile(`${till}favicon.png`);
console.log("Ikonerna är klara.");
