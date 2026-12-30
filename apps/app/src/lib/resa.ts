import type { Vaderlage } from "@kardua/passform";
import type { Sko, Underlag } from "@kardua/shopify";
import type { Hyllsko } from "./kund";
import { t } from "./texter";

export const langder = [1, 2, 7, 14] as const;
export const vaderval: readonly Vaderlage[] = ["torrt", "regn", "slask", "minusgrader", "varme"];
export const underlagsval: readonly Underlag[] = ["gata", "kullersten", "gras", "sno", "inne"];

/** Skon så som packningen räknar på den. Var den går står i butiken. Om en egen sko vet vi inget, så där räknar vi bara med gatan. */
export type Resesko = Hyllsko & { underlag: readonly string[] };
export function tillResa(sko: Hyllsko, butiken: readonly Sko[]): Resesko {
  const ur = sko.handle ? butiken.find((s) => s.handle === sko.handle) : undefined;
  return { ...sko, underlag: sko.underlag?.length ? sko.underlag : ur?.underlag.length ? ur.underlag : ["gata"] };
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

/** Vad som visas innan man har ställt något eget på hyllan: våra egna foton, inte skor ur butiken. Samma par och tal som på sajten, och de kallas exempel. */
const exemplen = [
  { id: "omvag", form: "lag", typ: "sneaker", pris: 1299, forut: 48, vader: ["torrt", "varme"], underlag: ["gata", "kullersten", "inne"] },
  { id: "sent", form: "lag", typ: "sneaker", pris: 1199, forut: 112, vader: ["torrt", "regn"], underlag: ["gata", "kullersten", "inne"] },
  { id: "backe", form: "hog", typ: "kanga", pris: 1799, forut: 31, vader: ["regn", "slask", "minusgrader"], underlag: ["gata", "kullersten", "sno", "gras"] },
  { id: "kvarter", form: "lag", typ: "sneaker", pris: 1199, forut: 9, vader: ["torrt", "varme"], underlag: ["gata", "gras", "inne"] },
  { id: "vals", form: "ballerina", typ: "ballerina", pris: 899, forut: 4, vader: ["torrt", "varme"], underlag: ["inne", "gata"] },
] as const;
export const exempelhylla = (): Hyllsko[] =>
  exemplen.map((s) => ({ ...s, vader: [...s.vader], underlag: [...s.underlag], id: `exempel-${s.id}`, handle: null, namn: t(`skoval.exempel.${s.id}`), foto: null, bild: `/bilder/${s.id}-fri.webp`, eu: 42, material: "lader", burna: [], vardad: null, paVag: false, tillagd: "2026-11-01" }));
