import type { Sko } from "@kardua/shopify";

/** Det kortet behöver veta. Resten av skon stannar på servern. */
export type Kortsko = Pick<Sko, "handle" | "namn" | "rubrik" | "kategori" | "typ" | "alt" | "pris" | "forePris" | "storlekar" | "granser" | "bilder" | "exempel">;
export const kort = ({ handle, namn, rubrik, kategori, typ, alt, pris, forePris, storlekar, granser, bilder, exempel }: Sko): Kortsko => ({ handle, namn, rubrik, kategori, typ, alt, pris, forePris, storlekar, granser, bilder, exempel });
