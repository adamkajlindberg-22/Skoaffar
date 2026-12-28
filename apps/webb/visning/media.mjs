/* Kopierar bilder, filmer och 3D-skor och gör bilderna i färdiga storlekar. Det som redan är gjort hoppas över. */
import { copyFile, mkdir, readdir, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const fran = fileURLToPath(new URL("../public/", import.meta.url));
/** GitHub Pages har inget tak på 256 MB, så där följer filmernas alla format med. */
export const pages = process.env.KARDUA_PAGES === "1";
export const ut = fileURLToPath(new URL("../.visning/", import.meta.url));
/* En sida på claude.ai rymmer högst 512 filer. Därför finns bara de storlekar som någon skärm väljer: telefoner får ett eget utsnitt, så de breda bilderna behöver inga små steg. */
const steg = (b, h, namn) => {
  if (namn.includes("-fri")) return [480];
  if (b >= 5120) return [2048, 3840];
  if (b === 3840) return namn.includes("-par") ? [1200, 2048] : [2048];
  if (b === h && !namn.includes("-telefon") && b !== 2160) return b > 2400 ? [640, 1200, 2048] : b > 1100 ? [640, 1200] : [640];
  if (h > b && b > 2160) return [1200, 2048];
  return namn.includes("-telefon") || (b > 2160 && b >= h) ? [1200] : [];
};

const aldre = async (mal, kalla) => { try { return (await stat(mal)).mtimeMs < (await stat(kalla)).mtimeMs; } catch { return true; } };
const kopiera = async (mapp, fil) => { if (await aldre(`${ut}${mapp}/${fil}`, `${fran}${mapp}/${fil}`)) await copyFile(`${fran}${mapp}/${fil}`, `${ut}${mapp}/${fil}`); };
export async function media() {
  await mkdir(`${ut}bilder`, { recursive: true });
  for (const m of ["slinga", "3d", "matt", "film/vaggen", "film/vaggen/bred", "film/vaggen/hog", "film/isar", "film/isar/bred", "film/isar/hog"]) {
    await mkdir(ut + m, { recursive: true });
    for (const f of await readdir(fran + m, { withFileTypes: true })) if (f.isFile() && (pages || !f.name.includes("-av1"))) await kopiera(m, f.name);
  }

  if (pages) await copyFile(`${fran}delning.jpg`, `${ut}delning.jpg`);

  const bilder = {};
  for (const f of await readdir(`${fran}bilder`)) {
    const kalla = `${fran}bilder/${f}`;
    const { width, height } = await sharp(kalla).metadata();
    const mindre = steg(width, height, f);
    bilder[`bilder/${f}`] = [...mindre, width];
    await kopiera("bilder", f);
    for (const b of mindre) {
      const mal = `${ut}bilder/${f.replace(".webp", `-${b}.webp`)}`;
      if (await aldre(mal, kalla)) await sharp(kalla).resize(b).webp({ quality: 86, effort: 5, smartSubsample: true }).toFile(mal);
    }
  }

  return bilder;
}
