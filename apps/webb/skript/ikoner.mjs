/* Ritar webbplatsens ikoner och bilden som syns när någon delar sajten, ur loggan i @kardua/design. Kör: npm run ikoner -w apps/webb. */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { ikonfarger as f, ikonSvg } from "../../../paket/design/logga/ikon.mjs";

const vag = (v) => fileURLToPath(new URL(v, import.meta.url));
const png = (val) => sharp(Buffer.from(ikonSvg({ ...f, ...val }))).png({ compressionLevel: 9 }).toBuffer();
/* Telefonen rundar hörnen själv, så de här fyller hela kvadraten och har ingen genomskinlighet. */
const hel = (val) => sharp(Buffer.from(ikonSvg({ ...f, ...val }))).flatten({ background: f.botten }).png({ compressionLevel: 9 }).toBuffer();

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

/* Flikens k är grövre än appikonens, och i sexton punkter ligger kanterna på hela punkter. */
await writeFile(vag("../src/app/icon.svg"), ikonSvg({ ...f, sida: 512, andel: 0.7, form: "flik", rund: 0.2 }));
await writeFile(vag("../src/app/favicon.ico"), ico([
  [16, await png({ sida: 16, andel: 1, form: "flik16", rund: 0.19 })],
  [32, await png({ sida: 32, andel: 0.7, form: "flik", rund: 0.2 })],
  [48, await png({ sida: 48, andel: 0.68, form: "flik", rund: 0.2 })],
]));
await writeFile(vag("../src/app/apple-icon.png"), await hel({ sida: 180, andel: 0.58 }));
await writeFile(vag("../public/ikon-192.png"), await png({ sida: 192, andel: 0.58, rund: 0.22 }));
await writeFile(vag("../public/ikon-512.png"), await png({ sida: 512, andel: 0.58, rund: 0.22 }));
await writeFile(vag("../public/ikon-mask-512.png"), await hel({ sida: 512, andel: 0.46 }));

/* Delningsbilden: loggan målad på sockeln under skon. Putsen syns igenom, annars ser den ditklistrad ut. */
const B = 1200, H = 630, bred = 440, x = 246, y = 424;
const scen = await sharp(vag("../public/bilder/hero-dag.webp")).extract({ left: 960, top: 648, width: 2880, height: 1512 }).resize(B, H).sharpen({ sigma: 0.5 }).toBuffer();
const ordmarke = (await readFile(vag("../../../paket/design/logga/kardua-pa-morkt.svg"), "utf8")).replace("<svg ", `<svg width="${bred}" `);
const { data: marke, info } = await sharp(Buffer.from(ordmarke)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const puts = await sharp(scen).extract({ left: x, top: y, width: info.width, height: info.height }).greyscale().raw().toBuffer();
const medel = puts.reduce((s, v) => s + v, 0) / puts.length;
for (let i = 0; i < puts.length; i++) {
  const ljus = Math.min(1.06, Math.max(0.72, 1 + ((puts[i] - medel) / medel) * 0.85));
  for (let k = 0; k < 3; k++) marke[i * 4 + k] = Math.min(255, marke[i * 4 + k] * ljus * 0.97);
}
await sharp(scen).composite([{ input: marke, raw: { width: info.width, height: info.height, channels: 4 }, left: x, top: y }])
  .jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(vag("../public/delning.jpg"));
console.log("Ikonerna är klara.");
