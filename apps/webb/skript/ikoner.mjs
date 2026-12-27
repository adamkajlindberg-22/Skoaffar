/* Ritar webbplatsens ikoner ur k-märket i @kardua/design. Kör: npm run ikoner -w webb. */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const vag = (v) => fileURLToPath(new URL(v, import.meta.url));
const kalla = await readFile(vag("../../../paket/design/src/banor.ts"), "utf8");
const stil = await readFile(vag("../../../paket/design/src/index.ts"), "utf8");
const stam = kalla.match(/kmarke = \{[^}]*?stam: "([^"]+)"/)[1];
const snore = kalla.match(/ordmarke = \{[^}]*?snore: "([^"]+)"/)[1];
const farg = (n) => stil.match(new RegExp(`${n}: "(#[0-9A-F]{6})"`))[1];
const [natt, patio, kalk] = ["natt", "patio", "kalk"].map(farg);

const marke = (sida, andel, radie = 0) => {
  const h = sida * andel, b = (h * 334.8) / 364.5;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sida} ${sida}" width="${sida}" height="${sida}"><rect width="${sida}" height="${sida}" rx="${radie}" fill="${kalk}"/><svg x="${((sida - b) / 2).toFixed(1)}" y="${((sida - h) / 2).toFixed(1)}" width="${b.toFixed(1)}" height="${h.toFixed(1)}" viewBox="0 0 334.8 364.5"><path d="${stam}" fill="${natt}"/><path d="${snore}" fill="${patio}"/></svg></svg>`;
};
const png = (sida, andel) => sharp(Buffer.from(marke(sida, andel))).flatten({ background: kalk }).ensureAlpha().png({ palette: false }).toBuffer();

/* En .ico är en liten lista över PNG-bilder. */
function ico(bilder) {
  const huvud = Buffer.alloc(6 + 16 * bilder.length);
  huvud.writeUInt16LE(1, 2); huvud.writeUInt16LE(bilder.length, 4);
  let plats = huvud.length;
  bilder.forEach(([sida, data], i) => {
    const r = 6 + 16 * i;
    huvud.writeUInt8(sida, r); huvud.writeUInt8(sida, r + 1); huvud.writeUInt16LE(1, r + 4); huvud.writeUInt16LE(32, r + 6);
    huvud.writeUInt32LE(data.length, r + 8); huvud.writeUInt32LE(plats, r + 12);
    plats += data.length;
  });
  return Buffer.concat([huvud, ...bilder.map(([, d]) => d)]);
}

await writeFile(vag("../src/app/icon.svg"), marke(512, 0.72, 96));
await writeFile(vag("../src/app/favicon.ico"), ico([[16, await png(16, 0.9)], [32, await png(32, 0.84)], [48, await png(48, 0.8)]]));
await writeFile(vag("../src/app/apple-icon.png"), await png(180, 0.58));
await writeFile(vag("../public/ikon-192.png"), await png(192, 0.6));
await writeFile(vag("../public/ikon-512.png"), await png(512, 0.6));
await writeFile(vag("../public/ikon-mask-512.png"), await png(512, 0.44));
console.log("Ikonerna är klara.");
