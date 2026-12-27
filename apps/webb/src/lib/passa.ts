import { bastaStorlek, bedom, luftFramforTan, inreMatt, langstaFoten, type Fotpar, type Passning, type Skostorlek } from "@kardua/passform";
import type { Sko, Storlek } from "@kardua/shopify";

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

/** Bästa storleken som går att köpa. Räknar bara med riktiga innermått om inte raknade tillåts. */
export function basta(sko: Sko, par: Fotpar, { raknade = false, slut = false } = {}) {
  const val = sko.storlekar.filter((s) => (slut || s.iLager) && (raknade || s.matt)).map(mattFor);
  return bastaStorlek(par, val, sko.typ, sko.granser ?? undefined);
}

export const sitter = (sko: Sko, par: Fotpar) => basta(sko, par)?.passning === "sitter";
