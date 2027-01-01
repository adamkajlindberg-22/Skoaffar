import { harSnoren, bedom, bedomPar, bedomBredd, bredasteFoten, inreMatt, langstaFoten, luftFramforTan, motEgen, type Breddpassning, slutsald, utrymme, valjStorlek, type Fotpar, type Heldom, type Passning, type Skostorlek } from "@kardua/passform";
import type { Sko, Storlek } from "@kardua/shopify";
import type { Hyllsko } from "./kund";

/* Samma regler som sajtens src/lib/passa.ts. Själva räkningen ligger i @kardua/passform. */

/** Foten som visas innan kunden har mätt sina egna. */
export const exempelfot: Fotpar = { vanster: { langd: 264, fel: 1 }, hoger: { langd: 267, fel: 1 }, metod: "linjal" };

/** Skons egen uppgift går före sorten. En loafer kan ha snören. */
export const snorad = (sko: Pick<Sko, "material" | "typ">) => sko.material.snoren !== null || harSnoren(sko.typ);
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

/** Så mycket luft framför tån ska just den skon ha. Leverantörens egna gränser går före sortens. */
export const granserna = (sko: Pick<Sko, "granser" | "typ">) => sko.granser ?? utrymme[sko.typ];

export function doma(sko: Sko, storlek: Storlek, par: Fotpar): Dom {
  const { fot, sida } = langstaFoten(par);
  const matt = mattFor(storlek);
  return { storlek: matt, passning: bedomPar(par, matt, sko.typ, sko.granser ?? undefined), langd: bedom(fot, matt, sko.typ, sko.granser ?? undefined), luft: luftFramforTan(fot, matt, granserna(sko)), sida };
}

/** Bredden döms på den bredaste foten, som inte alltid är den längsta. null när bredden på foten eller skon saknas. */
export function domaBredd(sko: Sko, storlek: Skostorlek, par: Fotpar): Breddpassning | null {
  return bedomBredd(bredasteFoten(par), storlek, sko.typ);
}

/** Bästa storleken som går att få. Räknar bara med riktiga innermått om inte räknade tillåts. */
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

/** Listan i butiken: vilka skor som visas, och varför resten är dolda. */
export function delaUpp(skor: readonly Sko[], par: Fotpar | null, baraSomSitter: boolean): { visas: Sko[]; dolda: number; utanMatt: number } {
  if (!par || !baraSomSitter) return { visas: [...skor], dolda: 0, utanMatt: 0 };
  const visas = skor.filter((s) => sitter(s, par));
  const utanMatt = skor.filter((s) => !harMatt(s)).length;
  return { visas, dolda: skor.length - visas.length - utanMatt, utanMatt };
}

/** Skon mot en som kunden redan har på hyllan. Innermåttet hämtas ur butiken, om skon kommer därifrån. */
export const motHyllan = (hylla: readonly Hyllsko[], butiken: readonly Sko[], sko: Pick<Sko, "handle" | "typ">, storlek: Storlek) =>
  motEgen(hylla.map((s) => { const ur = butiken.find((x) => x.handle === s.handle); return { ...s, form: ur?.typ ?? null, inre: ur?.storlekar.find((x) => x.eu === s.eu)?.matt?.inreLangd ?? null }; }), { handle: sko.handle, form: sko.typ }, storlek.matt);
