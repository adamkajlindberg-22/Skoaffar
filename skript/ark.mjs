/*
 * Lägger skärmbilderna från ett telefonprov på kartor och skriver dem i loggen, så att de går att se utan att hämta hem hela paketet.
 *   node skript/ark.mjs <mapp>
 * Varje rad: ARK <nr> <del> <base64>. Sätt ihop delarna med samma nummer till en jpg.
 */
import { readdirSync } from "node:fs";
import { basename, join } from "node:path";
import sharp from "sharp";

const B = 300, KOL = 6, PER = 12, TEXT = 26;
const mapp = process.argv[2];
const bilder = readdirSync(mapp, { recursive: true }).map(String).filter((f) => f.endsWith(".png") && !/hierarchy|commands/.test(f)).sort((a, b) => basename(a).localeCompare(basename(b), "sv", { numeric: true }));
console.log(`${bilder.length} bilder`);
for (let n = 0; n * PER < bilder.length; n++) {
  const delar = await Promise.all(bilder.slice(n * PER, (n + 1) * PER).map(async (f) => {
    const { data, info } = await sharp(join(mapp, f)).resize({ width: B }).png().toBuffer({ resolveWithObject: true });
    const namn = basename(f, ".png").replace(/[<>&]/g, "").slice(0, 34);
    return { data, h: info.height, text: Buffer.from(`<svg width="${B}" height="${TEXT}"><text x="6" y="18" font-family="Helvetica, Arial, sans-serif" font-size="14">${namn}</text></svg>`) };
  }));
  const rader = [delar.slice(0, KOL), delar.slice(KOL)].filter((r) => r.length), hojder = rader.map((r) => TEXT + Math.max(...r.map((d) => d.h)));
  const lager = rader.flatMap((r, i) => r.flatMap((d, k) => { const top = i ? hojder[0] : 0, left = k * (B + 6); return [{ input: d.text, top, left }, { input: d.data, top: top + TEXT, left }]; }));
  const jpg = await sharp({ create: { width: KOL * (B + 6), height: hojder.reduce((a, b) => a + b), channels: 3, background: "#ffffff" } }).composite(lager).jpeg({ quality: 66, mozjpeg: true }).toBuffer();
  const text = jpg.toString("base64");
  for (let i = 0; i * 30_000 < text.length; i++) console.log(`ARK ${n + 1} ${i} ${text.slice(i * 30_000, (i + 1) * 30_000)}`);
}
