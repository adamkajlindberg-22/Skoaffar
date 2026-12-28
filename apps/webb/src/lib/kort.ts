import { latt, type Helsko, type Sko } from "@kardua/shopify";

/** Det kortet behöver veta. Resten av skon stannar på servern. */
export type Kortsko = Pick<Sko, "handle" | "namn" | "rubrik" | "kategori" | "typ" | "alt" | "pris" | "forePris" | "lagstaPris30" | "storlekar" | "granser" | "bilder" | "exempel">;
export const kort = ({ handle, namn, rubrik, kategori, typ, alt, pris, forePris, lagstaPris30, storlekar, granser, bilder, exempel }: Sko): Kortsko => ({ handle, namn, rubrik, kategori, typ, alt, pris, forePris, lagstaPris30, storlekar, granser, bilder, exempel });

/** Så många skor följer med sidan från början. */
export const FORSTA = 24;
/** De första skorna, och om det finns fler att hämta. */
export interface Urval { skor: Sko[]; fler: boolean }
export const urval = (skor: readonly Sko[], antal = FORSTA): Urval => ({ skor: skor.slice(0, antal), fler: skor.length > antal });
export { latt, type Helsko };
