import type { Motiv, Vitbild } from "./typer";

/** Hur stor skon får bli i rutan, och var golvet går. Då står alla skor lika stora på samma linje, hur leverantören än har fotat dem. */
export interface Plats { bredd: number; hojd: number; golv: number }
export const KORT: Plats = { bredd: 0.86, hojd: 0.7, golv: 0.8 };
export const MITT: Plats = { bredd: 0.88, hojd: 0.8, golv: NaN };
/** Skon ensam, i en ruta som har skons egen form. */
export const ENSAM: Plats = { bredd: 0.97, hojd: 0.97, golv: 0.985 };

/**
 * Var en hel bild (contain) ska ligga för att skon i den ska hamna rätt i rutan: först skalad, sedan flyttad, i andelar av rutan.
 * ruta: rutans bredd delat med höjden. hamta: hur mycket bredare än rutan bilden visas, så att den hämtas skarp nog.
 */
export function vitlage(v: Vitbild, ruta: number, plats: Plats = KORT): { x: number; y: number; skala: number; hamta: number } {
  const [bb, bh] = v.form >= ruta ? [1, ruta / v.form] : [v.form / ruta, 1];
  const skala = Math.min(3, Math.max(0.6, Math.min(plats.bredd / (v.b * bb), plats.hojd / (v.h * bh))));
  const x = -(v.x + v.b / 2 - 0.5) * bb * skala;
  const under = 0.5 + (v.y + v.h - 0.5) * bh * skala;
  const y = Number.isNaN(plats.golv) ? -(v.y + v.h / 2 - 0.5) * bh * skala : plats.golv - under;
  return { x, y, skala, hamta: skala * bb };
}
/** Skons bredd delat med höjden i en produktbild. */
export const vittform = (v: Vitbild) => (v.b * v.form) / v.h;

/** Hur stor del av motivet som syns när fotot fyller rutan. */
export const ryms = (m: Motiv, ruta: number) => Math.min(1, m.form > ruta ? ruta / m.form / m.b : m.form / ruta / m.h);

/**
 * Vilket foto som ska visa skon i en kvadratisk ruta. I ett brett miljöfoto syns ibland bara halva skon.
 * Finns ett foto där hela skon får plats tas det första sådana, annars behålls leverantörens ordning. En bild bakifrån eller av sulan duger inte.
 */
export function bastaFoto(foton: readonly (Vitbild | Motiv | undefined)[], hog: boolean): number {
  const [forst] = foton;
  if (!forst || "ljus" in forst || ryms(forst, 1) >= 0.8) return 0;
  const i = foton.findIndex((f) => !!f && ("ljus" in f ? vittform(f) >= (hog ? 0.6 : 1.5) && vittform(f) <= 3 : ryms(f, 1) >= 0.95));
  return Math.max(0, i);
}

/** Var fotot ska ligga för att motivet ska stå mitt i rutan, i procent. */
export function fokus(m: Motiv, ruta: number): { x: number; y: number } {
  const las = (mitt: number, syns: number) => (syns >= 0.999 ? 50 : Math.round(Math.min(1, Math.max(0, (mitt - syns / 2) / (1 - syns))) * 100));
  return { x: las(m.x + m.b / 2, m.form > ruta ? ruta / m.form : 1), y: las(m.y + m.h / 2, m.form > ruta ? 1 : m.form / ruta) };
}
