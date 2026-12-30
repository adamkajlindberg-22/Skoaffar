import { franButik, type Friform, type Vitbild } from "@kardua/shopify";
import type { ImageSource } from "expo-image";
import { bild } from "./bilder";
import { fotoUri } from "./foto";
import type { Hyllsko } from "./kund";
import { finnSko } from "./skor";

/** Skor utan foto står i sin kartong, så att platsen aldrig gapar tom. */
export const KARTONG = "/bilder/kartong-fri.webp";

/** Hur skon står på hyllan: friställd, som produktbild på vit botten, eller som ett foto i en ram. Kundens eget foto går alltid först. */
export type Hyllfoto = { sort: "fri"; vag: string; form: Friform | "kartong" } | { sort: "vitt"; vag: string; vitt: Vitbild } | { sort: "tavla"; kalla: number | ImageSource };

export function hyllfoto(sko: Hyllsko, bredd = 84): Hyllfoto {
  if (sko.foto) return { sort: "tavla", kalla: { uri: fotoUri(sko.foto) } };
  /* Bilden sparades när skon ställdes dit, och finns kvar när skon har slutat säljas. En sko från en annan enhet vet inte hur bilden är tagen, men det vet butiken. */
  const ur = finnSko(sko.handle);
  const b = sko.bild && (sko.form || sko.vitt) ? sko : ur ? franButik(ur) : sko;
  if (b.bild && b.form) return { sort: "fri", vag: b.bild, form: b.form };
  if (b.bild && b.vitt) return { sort: "vitt", vag: b.bild, vitt: b.vitt };
  const kalla = b.bild ? bild(b.bild, bredd) : null;
  return kalla ? { sort: "tavla", kalla } : { sort: "fri", vag: KARTONG, form: "kartong" };
}

/** Skons foto till Ditt skoår: kundens eget, annars skon i sin miljö. En produktbild på vit botten är inget foto att fylla en sida med, och då svarar den null. andra ger ett annat foto av samma sko. */
export function arsfoto(sko: Hyllsko, andra = false, bredd?: number): number | ImageSource | null {
  if (sko.foto) return { uri: fotoUri(sko.foto) };
  const ur = finnSko(sko.handle);
  if (!ur || ur.bilder.vitt) return null;
  return bild(andra ? (ur.bilder.nara.find((n) => !n.vitt)?.src ?? ur.bilder.kort) : ur.bilder.kort, bredd);
}
