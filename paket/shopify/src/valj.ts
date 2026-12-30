import { grad, type Plagg } from "./matcha";
import { sok, tolkaFraga } from "./sok";
import { iLager, tillfallen } from "./sorter";
import type { Kategori, Sko } from "./typer";

/** Hjälp mig välja: fyra frågor och högst tre par. Bygger på samma sökning som Fråga och butiken, så att de aldrig säger emot varandra. */
export type Tillfalle = (typeof tillfallen)[number];
export const arTillfalle = (s: string | null | undefined): s is Tillfalle => !!s && (tillfallen as readonly string[]).includes(s);

const sokord: Record<Tillfalle, string> = { regn: "regn och slask", kontor: "till kontoret", fest: "bröllop", lopning: "löpning", skog: "vandring i skogen", sommar: "varma dagar", hemma: "inneskor" };
const utanKlader: ReadonlySet<Tillfalle> = new Set(["lopning", "skog", "hemma"]);
/** Sökningen är generös. Till kontoret föreslår vi ändå inte skor för träning, stranden eller hemmet. */
const inteTill: Partial<Record<Tillfalle, readonly Kategori[]>> = { kontor: ["lopskor", "sandaler", "tofflor"] };
/** På löprundan, i skogen och hemma väljer man inte skon efter byxorna. Då ställs inte frågan. */
export const fragarKlader = (f: Tillfalle): boolean => !utanKlader.has(f);

/** Taken i prisfrågan, i butikens valuta. */
export const pristak = [1000, 1500, 2000] as const;

export interface Valjsvar { for: Tillfalle; /** null: vet inte än. */ till: Plagg | null; /** null: priset spelar ingen roll. */ max: number | null }
/** nara: bästa storleken är lite tajt eller rymlig. okand: skon saknar innermått, eller så vet vi inget om fötterna. */
export type Sits = "sitter" | "nara" | "okand" | "sitter_inte";
export interface Valt {
  sko: Sko;
  /** Så mycket kostar skon över kundens tak. 0 när den ryms. */
  over: number;
  /** Färgen går inte till plagget. */
  krock: boolean;
  sits: Sits;
}

/* En sula kan göra en rymlig sko bra. Färgen är smak, priset är en gräns och en sko som inte sitter är inget förslag alls. */
const avsteg = (v: Valt) => (v.sits === "nara" ? 1 : 0) + (v.krock ? 2 : 0) + (v.over > 0 ? 4 : 0) + (v.sits === "sitter_inte" ? 8 : 0);

/** Alla skor för tillfället, bäst först, med det som inte stämmer utskrivet. */
export function valjAlla(skor: readonly Sko[], { for: f, till, max }: Valjsvar, sits: (s: Sko) => Sits): Valt[] {
  return sok(skor.filter(iLager), tolkaFraga(sokord[f]))
    .filter(({ sko }) => !inteTill[f]?.includes(sko.kategori))
    .map(({ sko, betyg }) => {
      const g = till && sko.farg ? grad(till, sko.farg) : null;
      const v: Valt = { sko, over: max === null ? 0 : Math.max(0, sko.pris.belopp - max), krock: g !== null && g < 2, sits: sits(sko) };
      return { v, betyg: betyg + (g ?? 0) * 1.5 - (v.sits === "okand" ? 1 : 0) };
    })
    .sort((a, b) => avsteg(a.v) - avsteg(b.v) || b.betyg - a.betyg || a.v.sko.pris.belopp - b.v.sko.pris.belopp)
    .map(({ v }) => v);
}

/**
 * Högst tre par, helst av olika sort. Stämmer inget på allt kommer de som är närmast, och `stammer` är falskt så att sidan kan säga det.
 * `sorter` är de sorter som passar tillfället och foten. Kunden kan hålla sig till en av dem.
 */
export function valjTre(skor: readonly Sko[], svar: Valjsvar, sits: (s: Sko) => Sits, sort: Kategori | null = null): { val: Valt[]; stammer: boolean; antal: number; sorter: Kategori[] } {
  const passar = valjAlla(skor, svar, sits);
  const sorter = [...new Set(passar.filter((v) => v.sits !== "sitter_inte").map((v) => v.sko.kategori))];
  const alla = sort && sorter.includes(sort) ? passar.filter((v) => v.sko.kategori === sort) : passar;
  const minst = alla[0] ? avsteg(alla[0]) : 0;
  const lika = alla.filter((v) => avsteg(v) === minst);
  const val: Valt[] = [];
  /* Först en av varje sort, sedan fler av samma. En modell i en annan färg är inget nytt förslag. */
  for (const nySort of [true, false]) for (const v of lika) {
    if (val.length < 3 && !val.includes(v) && !val.some((x) => x.sko.syskon.includes(v.sko.handle) || (nySort && x.sko.kategori === v.sko.kategori))) val.push(v);
  }
  return { val, stammer: alla.length > 0 && minst === 0, antal: minst === 0 ? lika.length : 0, sorter };
}
