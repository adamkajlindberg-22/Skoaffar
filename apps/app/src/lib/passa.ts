import { bastaStorlek, bedom, bedomBredd, bredasteFoten, inreMatt, langstaFoten, luftFramforTan, type Breddpassning, type Fotpar, type Passning, type Skostorlek } from "@kardua/passform";
import type { Sko, Storlek } from "@kardua/shopify";

/* Samma regler som sajtens src/lib/passa.ts. Själva räkningen ligger i @kardua/passform. */

/** Foten som visas innan kunden har mätt sina egna. */
export const exempelfot: Fotpar = { vanster: { langd: 264, fel: 1 }, hoger: { langd: 267, fel: 1 }, metod: "linjal" };

export const harMatt = (sko: Sko) => sko.storlekar.some((s) => s.matt !== null);
export const mattFor = (s: Storlek): Skostorlek => s.matt ?? inreMatt(s.eu);

export interface Dom {
  storlek: Skostorlek;
  passning: Passning;
  luft: number;
  sida: "vanster" | "hoger" | "lika";
}

export function doma(sko: Sko, storlek: Storlek, par: Fotpar): Dom {
  const { fot, sida } = langstaFoten(par);
  const matt = mattFor(storlek);
  return { storlek: matt, passning: bedom(fot, matt, sko.typ, sko.granser ?? undefined), luft: luftFramforTan(fot, matt), sida };
}

/** Bredden döms på den bredaste foten, som inte alltid är den längsta. null när bredden på foten eller skon saknas. */
export function domaBredd(sko: Sko, storlek: Skostorlek, par: Fotpar): Breddpassning | null {
  return bedomBredd(bredasteFoten(par), storlek, sko.typ);
}

/** Bästa storleken som går att få. Räknar bara med riktiga innermått om inte räknade tillåts. */
export function basta(sko: Sko, par: Fotpar, { raknade = false, slut = false } = {}) {
  const val = sko.storlekar.filter((s) => (slut || s.iLager) && (raknade || s.matt)).map(mattFor);
  return bastaStorlek(par, val, sko.typ, sko.granser ?? undefined);
}

export const sitter = (sko: Sko, par: Fotpar) => basta(sko, par)?.passning === "sitter";

/** Listan i butiken: vilka skor som visas, och varför resten är dolda. */
export function delaUpp(skor: readonly Sko[], par: Fotpar | null, baraSomSitter: boolean): { visas: Sko[]; dolda: number; utanMatt: number } {
  if (!par || !baraSomSitter) return { visas: [...skor], dolda: 0, utanMatt: 0 };
  const visas = skor.filter((s) => sitter(s, par));
  const utanMatt = skor.filter((s) => !harMatt(s)).length;
  return { visas, dolda: skor.length - visas.length - utanMatt, utanMatt };
}
