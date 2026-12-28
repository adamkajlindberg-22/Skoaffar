import type { Vaderlage } from "@kardua/passform";
import type { Sko, Underlag } from "@kardua/shopify";
import type { Hyllsko } from "./kund";

export const langder = [1, 2, 7, 14] as const;
export const vaderval: readonly Vaderlage[] = ["torrt", "regn", "slask", "minusgrader", "varme"];
export const underlagsval: readonly Underlag[] = ["gata", "kullersten", "gras", "sno", "inne"];

/** Skon så som packningen räknar på den. Var den går står i butiken. Om en egen sko vet vi inget, så där räknar vi bara med gatan. */
export type Resesko = Hyllsko & { underlag: readonly string[] };
export function tillResa(sko: Hyllsko, butiken: readonly Sko[]): Resesko {
  const ur = sko.handle ? butiken.find((s) => s.handle === sko.handle) : undefined;
  return { ...sko, underlag: ur?.underlag.length ? ur.underlag : ["gata"] };
}

export type Krav = Vaderlage | Underlag;
type Uppgifter = { vader: readonly string[]; underlag: readonly string[] };
/** En sko för torrt väder går också i värme. */
const klararEtt = (sko: Uppgifter, k: Krav) => sko.vader.includes(k) || sko.underlag.includes(k) || (k === "varme" && sko.vader.includes("torrt"));
/** Det i resan som paret klarar, i samma ordning som man valde. */
export const klarar = (sko: Uppgifter, krav: readonly Krav[]): Krav[] => krav.filter((k) => klararEtt(sko, k));
/** Skorna i butiken som klarar det som saknades. Ett okänt krav, till exempel ur en gammal länk, visar alla. */
export const arKrav = (k: string | undefined): k is Krav => !!k && ([...vaderval, ...underlagsval] as string[]).includes(k);
export const somKlarar = (butiken: readonly Sko[], k: Krav): Sko[] => butiken.filter((s) => klararEtt(s, k));

/** Vad som visas innan man har ställt något eget på hyllan. Samma skor och tal som på sajten, och de kallas exempel. */
const exempeltal: readonly (readonly [handle: string, forut: number])[] = [["omvag", 48], ["sent", 112], ["backe", 31], ["kvarter", 9], ["vals", 4]];
export const exempelhylla = (butiken: readonly Sko[]): Hyllsko[] =>
  exempeltal.flatMap(([handle, forut]) => {
    const s = butiken.find((x) => x.handle === handle);
    return s ? [{ id: `exempel-${handle}`, handle, namn: s.namn, foto: null, eu: null, pris: s.pris.belopp, material: s.material.ovandel ?? "annat", vader: [...s.vader], burna: [], forut, vardad: null, paVag: false, tillagd: "2026-11-01" }] : [];
  });
