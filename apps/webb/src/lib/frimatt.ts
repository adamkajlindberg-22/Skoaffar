import type { Vitbild } from "@kardua/shopify";
import type { Hyllsko } from "./kund";

/** De friställda fotonas storlek i pixlar, och luften under sulan i procent av höjden. Där ligger skuggan. Talen skrivs ut av bildverkstad/bilder.py. */
const matt = {
  lag: { bredd: 1984, hojd: 693, fot: 8.1 },
  hog: { bredd: 1488, hojd: 960, fot: 4.4 },
  ballerina: { bredd: 1612, hojd: 696, fot: 6.6 },
  hel: { bredd: 1984, hojd: 1088, fot: 5.1 },
  skaft: { bredd: 1984, hojd: 1664, fot: 3.4 },
  kartong: { bredd: 1736, hojd: 700, fot: 7 },
};
export type Fri = keyof typeof matt;

/** Skor utan foto står i sin kartong, så att platsen aldrig gapar tom. */
export const KARTONG = "/bilder/kartong-fri.webp";

export const friMatt = (f: Fri) => matt[f];

/** Hur skon står: friställd, som produktbild på vit botten, eller som ett eget foto ställt som en tavla. Utan bild står den i sin kartong. */
export type Hyllsort = Fri | "vitt" | "tavla";
export const hyllsort = (s: Pick<Hyllsko, "bild" | "form" | "vitt">): Hyllsort => (!s.bild ? "kartong" : (s.form ?? (s.vitt ? "vitt" : "tavla")));

/** Skons bredd delat med höjden i en produktbild. */
export const vittform = (v: Vitbild) => (v.b * v.form) / v.h;
/** Bredden som får plats i en ruta, i samma enhet som måtten. */
export const breddI = (sort: Hyllsort, v: Vitbild | null | undefined, bredd: number, hojd: number) =>
  Math.min(bredd, hojd * (sort === "vitt" && v ? vittform(v) : sort === "tavla" || sort === "vitt" ? 0.8 : matt[sort].bredd / matt[sort].hojd));
/** Hur bred skon får vara utan att den blir högre än platsen. */
export const vittbredd = (v: Vitbild, bredd: number, hojd: number) => Math.min(bredd, hojd * vittform(v));
