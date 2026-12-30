import { fokus, KORT, vitlage, type Motiv, type Plats, type Vitbild } from "@kardua/shopify";
import type { CSSProperties } from "react";

export { KORT, MITT, ryms, type Plats } from "@kardua/shopify";

/** Stilen som ställer skon rätt i rutan. Räknas ut i @kardua/shopify, på samma sätt som i appen. */
export function stallVit(v: Vitbild, ruta: number, plats: Plats = KORT): { style: CSSProperties; skala: number } {
  const { x, y, skala, hamta } = vitlage(v, ruta, plats);
  const r = (n: number) => Math.round(n * 10000) / 100;
  return { style: { ...(v.ljus > 1.004 ? { filter: `brightness(${v.ljus})` } : {}), "--stall": `translate(${r(x)}%, ${r(y)}%) scale(${Math.round(skala * 1000) / 1000})` } as CSSProperties, skala: hamta };
}

/** Var fotot ska ligga för att motivet ska stå mitt i rutan. */
export const fokusera = (m: Motiv, ruta: number): string => { const { x, y } = fokus(m, ruta); return `${x}% ${y}%`; };

/** Samma sizes, men för en bild som visas större eller mindre än sin ruta. Villkoren inom parentes ändras inte. */
export const skalaSizes = (sizes: string, k: number) => sizes.split(/,\s*(?![^()]*\))/).map((del) => { const [, villkor = "", matt = ""] = del.match(/^(\([^)]*\)\s+)?(.*)$/) ?? []; return villkor + matt.replace(/(\d+(?:\.\d+)?)(vw|vh|px|rem)/g, (_, n: string, e: string) => `${Math.round(Number(n) * k * 10) / 10}${e}`); }).join(", ");
