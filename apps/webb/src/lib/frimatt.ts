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

/** Vilket friställt foto skon har. null betyder ett eget foto, som ställs dit som en tavla. */
export const friFor = (s: Pick<Hyllsko, "bild" | "form">): Fri | null => (s.bild ? s.form : "kartong");
export const friMatt = (f: Fri) => matt[f];
