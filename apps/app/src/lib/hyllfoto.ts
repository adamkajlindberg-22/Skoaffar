import { fokus, franButik, type Friform, type Motiv, type Vitbild } from "@kardua/shopify";
import type { ImageSource } from "expo-image";
import { useState } from "react";
import { bild } from "./bilder";
import { fotoUri } from "./foto";
import type { Hyllsko } from "./kund";
import { finnSko } from "./skor";

/** Skor utan foto står i sin kartong, så att platsen aldrig gapar tom. */
export const KARTONG = "/bilder/kartong-fri.webp";

/** Hur skon står på hyllan: friställd, som produktbild på vit botten, eller som ett foto i en ram. Kundens eget foto går alltid först. */
export type Hyllfoto = { sort: "fri"; vag: string; form: Friform | "kartong" } | { sort: "vitt"; vag: string; vitt: Vitbild } | { sort: "tavla"; kalla: number | ImageSource };

/** borta: en bild som inte gick att hämta. Har leverantören tagit bort den står skon i sin kartong. */
export function hyllfoto(sko: Hyllsko, bredd = 84, borta: string | null = null): Hyllfoto {
  if (sko.foto) return { sort: "tavla", kalla: { uri: fotoUri(sko.foto) } };
  /* Bilden sparades när skon ställdes dit, och finns kvar när skon har slutat säljas. En sko från en annan enhet vet inte hur bilden är tagen, men det vet butiken. */
  const ur = finnSko(sko.handle);
  const nu = ur && franButik(ur), sparad = sko.bild && sko.bild !== borta && (sko.form || sko.vitt) ? sko : null;
  const b = sparad ?? (nu && nu.bild !== borta ? nu : { ...sko, bild: sko.bild === borta ? null : sko.bild });
  if (b.bild && b.form) return { sort: "fri", vag: b.bild, form: b.form };
  if (b.bild && b.vitt) return { sort: "vitt", vag: b.bild, vitt: b.vitt };
  const kalla = b.bild ? bild(b.bild, bredd) : null;
  return kalla ? { sort: "tavla", kalla } : { sort: "fri", vag: KARTONG, form: "kartong" };
}

/** Som hyllfoto, i en ruta som minns om bilden är borta. fel ges till bilden. */
export function useHyllfoto(sko: Hyllsko | null, bredd?: number): { foto: Hyllfoto | null; fel: () => void } {
  const [borta, sattBorta] = useState<string | null>(null);
  const foto = sko && hyllfoto(sko, bredd, borta);
  /* Går inte sidans egen kartong att hämta finns inget mer att byta till. */
  return { foto, fel: () => { const vag = foto && "vag" in foto ? foto.vag : sko?.bild; if (vag && vag !== KARTONG) sattBorta(vag); } };
}

/**
 * Skons foto till Ditt skoår: kundens eget, annars skon i sin miljö. En produktbild på vit botten är inget foto att fylla en sida med, och då svarar den null.
 * andra ger ett annat foto av samma sko. plats ställer skon mitt i rutan, så att den inte beskärs.
 */
export function arsfoto(sko: Hyllsko, ruta: number, andra = false, bredd?: number): { source: number | ImageSource; contentPosition?: { left: `${number}%`; top: `${number}%` } } | null {
  if (sko.foto) return { source: { uri: fotoUri(sko.foto) } };
  const ur = finnSko(sko.handle);
  if (!ur || ur.bilder.vitt) return null;
  const nara = andra ? ur.bilder.nara.find((n) => !n.vitt) : undefined;
  const motiv: Motiv | undefined = nara ? nara.motiv : ur.bilder.motiv?.kort, f = motiv && fokus(motiv, ruta);
  const source = bild(nara?.src ?? ur.bilder.kort, bredd);
  return source === null ? null : { source, ...(f && { contentPosition: { left: `${f.x}%`, top: `${f.y}%` } }) };
}
