import type { Motiv, Vitbild } from "@kardua/shopify";
import type { CSSProperties } from "react";

/** Hur stor skon får bli i rutan, och var golvet går. Då står alla skor lika stora på samma linje, hur leverantören än har fotat dem. */
export interface Plats { bredd: number; hojd: number; golv: number }
export const KORT: Plats = { bredd: 0.86, hojd: 0.7, golv: 0.8 };
export const MITT: Plats = { bredd: 0.88, hojd: 0.8, golv: NaN };

/**
 * Flyttar och skalar en hel bild (object-fit: contain) så att skon i den hamnar rätt i rutan.
 * ruta: rutans bredd delat med höjden. skala: hur mycket större bilden blir än rutan, så att den hämtas skarp nog.
 */
export function stallVit(v: Vitbild, ruta: number, plats: Plats = KORT): { style: CSSProperties; skala: number } {
  const [bb, bh] = v.form >= ruta ? [1, ruta / v.form] : [v.form / ruta, 1];
  const skala = Math.min(3, Math.max(0.6, Math.min(plats.bredd / (v.b * bb), plats.hojd / (v.h * bh))));
  const dx = -(v.x + v.b / 2 - 0.5) * bb * skala;
  const under = 0.5 + (v.y + v.h - 0.5) * bh * skala;
  const dy = Number.isNaN(plats.golv) ? -(v.y + v.h / 2 - 0.5) * bh * skala : plats.golv - under;
  const r = (n: number) => Math.round(n * 10000) / 100;
  return {
    style: { ...(v.ljus > 1.004 ? { filter: `brightness(${v.ljus})` } : {}), "--stall": `translate(${r(dx)}%, ${r(dy)}%) scale(${Math.round(skala * 1000) / 1000})` } as CSSProperties,
    skala: skala * bb,
  };
}

/** Hur stor del av motivet som syns när fotot fyller rutan. */
export const ryms = (m: Motiv, ruta: number) => Math.min(1, m.form > ruta ? ruta / m.form / m.b : m.form / ruta / m.h);

/** Var fotot ska ligga för att motivet ska stå mitt i rutan. */
export function fokusera(m: Motiv, ruta: number): string {
  const las = (mitt: number, syns: number) => (syns >= 0.999 ? 50 : Math.round(Math.min(1, Math.max(0, (mitt - syns / 2) / (1 - syns))) * 100));
  return `${las(m.x + m.b / 2, m.form > ruta ? ruta / m.form : 1)}% ${las(m.y + m.h / 2, m.form > ruta ? 1 : m.form / ruta)}%`;
}

/** Samma sizes, men för en bild som visas större eller mindre än sin ruta. Villkoren inom parentes ändras inte. */
export const skalaSizes = (sizes: string, k: number) => sizes.split(/,\s*(?![^()]*\))/).map((del) => { const [, villkor = "", matt = ""] = del.match(/^(\([^)]*\)\s+)?(.*)$/) ?? []; return villkor + matt.replace(/(\d+(?:\.\d+)?)(vw|vh|px|rem)/g, (_, n: string, e: string) => `${Math.round(Number(n) * k * 10) / 10}${e}`); }).join(", ");
