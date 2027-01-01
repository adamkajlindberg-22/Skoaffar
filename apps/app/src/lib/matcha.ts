import { blanda, forKlader, grad, hoppskal, matcha, matchskal, plaggen, sittandeForst, type Fargnyckel, type Klader, type Matchskal, type Plagg, type Sko } from "@kardua/shopify";
import type { Fotpar } from "@kardua/passform";
import type { Hyllsko } from "./kund";
import { sitter } from "./passa";

/** Skorna som finns i fotot, i den ordning vi föredrar dem när flera går lika bra. Samma som på sajten. */
export const iFotot = [["omvag", "konjak"], ["kvarter", "vit"], ["sent", "svart"], ["kaj", "marin"]] as const satisfies readonly (readonly [string, Fargnyckel])[];
export type Fotosko = (typeof iFotot)[number][0];
export const battre = (p: Plagg): Fotosko => iFotot.reduce((a, b) => (grad(p, b[1]) > grad(p, a[1]) ? b : a))[0];
export const kladval: readonly Klader[] = ["alla", "vardag", "fint"];
export const arPlagg = (s: string | undefined): s is Plagg => !!s && (plaggen as readonly string[]).includes(s);

const skalen: readonly Matchskal[] = ["varm", "vit", "ton", "mork", "lugn"];
/** Skorna till plagget: grupperade efter varför de går ihop, de som också går bra, och färgerna vi hade hoppat över. Går två par lika bra kommer det som sitter först. */
export function skorTill(plagg: Plagg, skor: readonly Sko[], klader: Klader, par: Fotpar | null = null) {
  const iOrdning = (l: Sko[]) => sittandeForst(blanda(l), par && ((s) => sitter(s, par)));
  const { bast, bra } = matcha(plagg, forKlader(skor, klader));
  const { hoppa } = matcha(plagg, skor);
  return {
    grupper: skalen.map((s) => ({ skal: s, skor: iOrdning(bast.filter((x) => matchskal(plagg, x.farg!) === s)) })).filter((g) => g.skor.length).sort((a, b) => b.skor.length - a.skor.length),
    bra: iOrdning(bra),
    hoppa: (["nara", "strider"] as const).map((h) => ({ skal: h, farger: hoppa.filter((f) => hoppskal(f) === h) })).filter((h) => h.farger.length),
  };
}

/** Paren på hyllan som går till plagget, bäst först. Färgen på ett eget foto vet vi inte, så de skorna är inte med. */
export const hyllanTill = (plagg: Plagg, hylla: readonly Hyllsko[], skor: readonly Sko[]) =>
  hylla.flatMap((sko) => {
    const farg = skor.find((s) => s.handle === sko.handle)?.farg;
    return !sko.paVag && farg && grad(plagg, farg) >= 2 ? [{ sko, grad: grad(plagg, farg) }] : [];
  }).sort((a, b) => b.grad - a.grad);
