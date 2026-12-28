import { bedom, bedomPar, luftFramforTan, inreMatt, langstaFoten, motEgen, slutsald, valjStorlek, type Fotpar, type Heldom, type Passning, type Skostorlek } from "@kardua/passform";
import type { Sko, Storlek } from "@kardua/shopify";
import { formFor, somPar } from "./hylla";
import type { Hyllsko } from "./kund";

/** Foten som visas innan kunden har mätt sina egna. */
export const exempelfot: Fotpar = { vanster: { langd: 264, fel: 1 }, hoger: { langd: 267, fel: 1 }, metod: "linjal" };

export const harMatt = (sko: Sko) => sko.storlekar.some((s) => s.matt !== null);
export const mattFor = (s: Storlek): Skostorlek => s.matt ?? inreMatt(s.eu);

export interface Dom {
  storlek: Skostorlek;
  /** Längden och bredden tillsammans. */
  passning: Heldom;
  /** Bara längden. */
  langd: Passning;
  luft: number;
  sida: "vanster" | "hoger" | "lika";
}

export function doma(sko: Sko, storlek: Storlek, par: Fotpar): Dom {
  const { fot, sida } = langstaFoten(par);
  const matt = mattFor(storlek);
  return { storlek: matt, passning: bedomPar(par, matt, sko.typ, sko.granser ?? undefined), langd: bedom(fot, matt, sko.typ, sko.granser ?? undefined), luft: luftFramforTan(fot, matt), sida };
}

/** Bästa storleken som går att köpa. Räknar bara med riktiga innermått om inte raknade tillåts. */
export const basta = (sko: Sko, par: Fotpar, val?: { raknade?: boolean; slut?: boolean }) => valjStorlek(sko.storlekar, par, sko.typ, sko.granser ?? undefined, val);

/** Storleken bilden visar innan kunden har valt. Sitter ingen visas den som är närmast, inte den minsta. */
export function narmast(sko: Sko, par: Fotpar): Storlek {
  const eu = basta(sko, par, { raknade: true })?.storlek.eu ?? basta(sko, par, { raknade: true, slut: true })?.storlek.eu;
  const fot = langstaFoten(par).fot.langd;
  const avstand = (s: Storlek) => Math.abs(mattFor(s).inreLangd - fot - 10);
  return sko.storlekar.find((s) => s.eu === eu) ?? [...sko.storlekar].sort((a, b) => avstand(a) - avstand(b))[0]!;
}

/** Storleken som hade suttit, men är slut. */
export const slutsaldFor = (sko: Sko, par: Fotpar) => slutsald(sko.storlekar, par, sko.typ, sko.granser ?? undefined);

export const sitter = (sko: Sko, par: Fotpar) => basta(sko, par)?.passning === "sitter";

/** Skon mot en som kunden redan har på hyllan. */
export const motHyllan = (hylla: readonly Hyllsko[], sko: Pick<Sko, "handle" | "typ">, storlek: Storlek) => motEgen(hylla.map((s) => ({ ...s, ...somPar(s) })), { handle: sko.handle, form: formFor(sko) }, storlek.matt);
