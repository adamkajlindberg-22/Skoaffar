import type { Valtfoto } from "./foto";

/** Var skon står: mitten och bredden i delar av bilden, vridningen i radianer. Då stämmer det på alla skärmar. */
export interface Skolage { x: number; y: number; storlek: number; vrid: number }

/** Var skon får plats på våra egna platser. Bilderna heter likadant i bilder.ts. */
export const platser = {
  kullersten: { x: 0.52, y: 0.72, storlek: 0.62, vrid: 0 },
  trappa: { x: 0.52, y: 0.7, storlek: 0.42, vrid: 0 },
  tra: { x: 0.52, y: 0.74, storlek: 0.56, vrid: 0 },
  sno: { x: 0.5, y: 0.74, storlek: 0.6, vrid: 0 },
} as const satisfies Record<string, Skolage>;
export type Plats = keyof typeof platser;
export const platsnamn = Object.keys(platser) as Plats[];
/** I kundens eget foto börjar skon i mitten, lite nedanför, där golvet brukar vara. */
export const EGET: Skolage = { x: 0.5, y: 0.66, storlek: 0.5, vrid: 0 };

export const MINST = 0.12;
export const STORST = 2;
export function mellan(v: number, a: number, b: number) {
  "worklet";
  return Math.min(b, Math.max(a, v));
}

/** Hela fotot syns alltid, för det är hela fotot som sparas. Så stort det går i den plats som finns. */
export function fotoyta(foto: Pick<Valtfoto, "bredd" | "hojd"> | null, bredd: number, hogst: number): { bredd: number; hojd: number } {
  const kvot = foto ? foto.hojd / foto.bredd : 1;
  const b = Math.min(bredd, hogst / kvot);
  return { bredd: Math.round(b), hojd: Math.round(b * kvot) };
}
