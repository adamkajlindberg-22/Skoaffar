/* Ikonernas bygge, för sajten och appen. Kurvorna ritas av bildverkstad/logga.py. */
import { readFile } from "node:fs/promises";

const las = (fil) => readFile(new URL(fil, import.meta.url), "utf8");
export const marken = JSON.parse(await las("marken.json"));
const stil = await las("../src/index.ts");
/* Paketet är TypeScript, så färgerna läses ur källtexten i stället för att importeras. */
const farg = (n) => stil.match(new RegExp(`${n}: "(#[0-9A-F]{6})"`))[1];
export const [natt, patio, kalk, sken] = ["natt", "patio", "kalk", "sken"].map(farg);

/** Snöret ligger närmast och är ljusast. Stapeln står bakom. */
export const ikonfarger = { botten: patio, stapel: sken, snore: kalk };

/**
 * K:et mitt på en kvadrat. andel är k:ets höjd av sidan, rund hörnens radie av sidan.
 * Öglan är rund och armarna spetsiga, så mitten flyttas en aning åt höger.
 */
export function ikonSvg({ sida, andel, form = "ikon", botten, stapel, snore, rund = 0 }) {
  const { ruta: [x, y, b, h], stapel: s, snore: l } = marken[form];
  const k = (sida * andel) / h, n = (v) => Number(v.toFixed(3));
  const delar = [stapel && `<path d="${s}" fill="${stapel}"/>`, snore && `<path d="${l}" fill="${snore}"/>`].filter(Boolean).join("");
  const golv = botten ? `<rect width="${sida}" height="${sida}" rx="${n(sida * rund)}" fill="${botten}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sida} ${sida}" width="${sida}" height="${sida}">${golv}<g transform="translate(${n((sida - b * k) / 2 - x * k + (form === "flik16" ? 0 : sida * 0.008))} ${n((sida - h * k) / 2 - y * k)}) scale(${n(k)})">${delar}</g></svg>`;
}
