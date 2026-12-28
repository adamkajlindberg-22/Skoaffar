import "server-only";
import { createHash } from "node:crypto";
import type { Motiv, Vitbild } from "@kardua/shopify";
import { unstable_cache } from "next/cache";
import sharp from "sharp";

const BREDD = 96;

/** En produktbild på vit botten har ljus. Ett miljöfoto har det inte. */
export type Slag = Vitbild | Motiv;
export const arVit = (s: Slag | undefined): s is Vitbild => !!s && "ljus" in s;

/** Motivet i ett miljöfoto är där det finns mest skarpa kanter: sömmar, snören och sulan. Väggen och golvet bakom är lugna. */
function hittaMotiv(data: Buffer, b: number, h: number, k: number): Motiv {
  const gra = (x: number, y: number) => { const i = (y * b + x) * k; return data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11; };
  const kanter = new Float64Array(b * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < b - 1; x++) kanter[y * b + x] = Math.abs(gra(x + 1, y) - gra(x - 1, y)) + Math.abs(gra(x, y + 1) - gra(x, y - 1));
  const grans = [...kanter].sort((a, c) => a - c)[Math.floor(kanter.length * 0.86)]!;
  const kol = new Float64Array(b), rad = new Float64Array(h);
  kanter.forEach((v, i) => { if (v > grans) { kol[i % b]! += v; rad[Math.floor(i / b)]! += v; } });
  const mellan = (l: Float64Array): [number, number] => {
    const allt = l.reduce((a, c) => a + c, 0);
    if (!allt) return [0, l.length];
    let sum = 0, fran = 0, till = l.length;
    for (let i = 0; i < l.length; i++) { const nu = sum + l[i]!; if (sum <= allt * 0.07 && nu > allt * 0.07) fran = i; if (sum <= allt * 0.93 && nu > allt * 0.93) { till = i + 1; break; } sum = nu; }
    return [fran, till];
  };
  const [x0, x1] = mellan(kol), [y0, y1] = mellan(rad), r = (n: number) => Math.round(n * 1000) / 1000;
  return { x: r(x0 / b), y: r(y0 / h), b: r((x1 - x0) / b), h: r((y1 - y0) / h), form: r(b / h) };
}

/**
 * Är fotot en produktbild på vit botten, och var i bilden står skon?
 * Leverantörer fotar olika tätt och på olika vita bottnar. Med svaret kan alla skor visas lika stora mot samma yta.
 */
export async function matBild(fil: Buffer): Promise<Slag> {
  const { data, info } = await sharp(fil).flatten({ background: "#fff" }).resize(BREDD).raw().toBuffer({ resolveWithObject: true });
  const { width: b, height: h, channels: k } = info;
  const ljus = (x: number, y: number) => { const i = (y * b + x) * k; return { min: Math.min(data[i]!, data[i + 1]!, data[i + 2]!), max: Math.max(data[i]!, data[i + 1]!, data[i + 2]!) }; };
  const kant: { min: number; max: number }[] = [];
  for (let x = 0; x < b; x++) for (const y of [0, 1, h - 2, h - 1]) kant.push(ljus(x, y));
  for (let y = 0; y < h; y++) for (const x of [0, 1, b - 2, b - 1]) kant.push(ljus(x, y));
  if (kant.filter((p) => p.min > 232 && p.max - p.min < 10).length < kant.length * 0.94) return hittaMotiv(data, b, h, k);
  const botten = kant.map((p) => p.min).sort((a, c) => a - c)[Math.floor(kant.length / 2)]!;
  let [x0, y0, x1, y1] = [b, h, -1, -1];
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const p = ljus(x, y); if (p.min < botten - 10) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }
  const andel = (n: number, av: number) => Math.round((n / av) * 1000) / 1000;
  const hel = x1 < 0 || (x1 - x0) * (y1 - y0) < b * h * 0.04;
  return { x: hel ? 0 : andel(x0, b), y: hel ? 0 : andel(y0, h), b: hel ? 1 : andel(x1 - x0 + 1, b), h: hel ? 1 : andel(y1 - y0 + 1, h), form: Math.round((b / h) * 1000) / 1000, ljus: Math.round((255 / botten) * 1000) / 1000 };
}

const minne = new Map<string, Slag | null>();

/* Högst så här många bilder hämtas samtidigt, hur många skor det än är. */
let lediga = 12;
const kon: (() => void)[] = [];
async function iTur<T>(gor: () => Promise<T>): Promise<T> {
  if (lediga > 0) lediga--; else await new Promise<void>((k) => kon.push(k));
  try { return await gor(); } finally { const nasta = kon.shift(); if (nasta) nasta(); else lediga++; }
}
async function mat(adress: string): Promise<Slag | null | undefined> {
  if (minne.has(adress)) return minne.get(adress);
  try {
    const url = new URL(adress);
    if (url.hostname !== "cdn.shopify.com") return null;
    url.searchParams.set("width", String(BREDD * 2));
    const svar = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!svar.ok) return undefined;
    const ut = await matBild(Buffer.from(await svar.arrayBuffer()));
    minne.set(adress, ut);
    return ut;
  } catch {
    return undefined; /* Går bilden inte att läsa just nu visas den som ett vanligt foto. */
  }
}

type Svar = [adress: string, slag: Slag | null | undefined][];
const mataAlla = (adresser: string[]): Promise<Svar> => Promise.all(adresser.map(async (a): Promise<Svar[number]> => [a, await iTur(() => mat(a))]));
/* Ett svar sparas i ett dygn, men bara om alla bilder gick att läsa. */
const sparad = unstable_cache(async (adresser: string[]) => { const svar = await mataAlla(adresser); if (svar.some(([, v]) => v === undefined)) throw new Error("ofullständig"); return svar; }, ["bildslag-3"], { revalidate: 86400 });
const hink = (adresser: string[]): Promise<Svar> => sparad(adresser).catch(() => mataAlla(adresser));

/** Mäter många bilder. De delas i hinkar efter sin adress, så att en ny bild bara mäter om sin egen hink. */
export async function bildslag(adresser: string[]): Promise<Map<string, Slag>> {
  const hinkar = new Map<string, string[]>();
  for (const a of [...new Set(adresser)].sort()) if (a.startsWith("https://")) { const n = createHash("sha1").update(a).digest("hex")[0]!; hinkar.set(n, [...(hinkar.get(n) ?? []), a]); }
  return new Map((await Promise.all([...hinkar.values()].map(hink))).flat().filter((x): x is [string, Slag] => !!x[1]));
}
