/**
 * Fotonas egna toner, som syns medan fotot hämtas: node skript/toner.mjs
 *
 * Varje foto får medelfärgen i sin övre och sin nedre halva. Friställda bilder är genomskinliga och får ingen. Kör om när ett foto byts.
 */
import { readdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const bilder = new URL("../public/bilder/", import.meta.url).pathname;
const namnen = (await readdir(bilder)).filter((f) => f.endsWith(".webp") && !/-(mobil|telefon|mask|fri)\.webp$/.test(f) && !/^(ovan-|tyg)/.test(f)).sort();
const rader = await Promise.all(namnen.map(async (f) => {
  const s = sharp(`${bilder}${f}`);
  if ((await s.stats()).isOpaque === false) return null;
  const p = await sharp(`${bilder}${f}`).removeAlpha().resize(1, 2, { fit: "fill", kernel: "linear" }).raw().toBuffer();
  const hex = (i) => [...p.subarray(i, i + 3)].map((v) => v.toString(16).padStart(2, "0")).join("");
  return `  "${f.slice(0, -5)}": "${hex(0)}${hex(3)}",`;
}));
await writeFile(new URL("../src/lib/toner.gen.ts", import.meta.url), `/* Görs av skript/toner.mjs. Ändra inte för hand. */\nexport const toner: Record<string, string> = {\n${rader.filter(Boolean).join("\n")}\n};\n`);
console.log(`${rader.filter(Boolean).length} foton`);
