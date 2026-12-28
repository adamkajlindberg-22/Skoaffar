import { blanda, type Sko } from "@kardua/shopify";
import type { Svepsvar } from "./kund";
import { SVEP_ANTAL } from "./smak";

/** En omgång med korten. När två sveper går båda igenom samma hög, och svaren jämförs först på slutet. */
export interface Omgang {
  hog: readonly Sko[];
  tva: boolean;
  person: 0 | 1;
  svar: readonly [readonly boolean[], readonly boolean[]];
}

const ny = (hog: readonly Sko[], tva: boolean): Omgang => ({ hog, tva, person: 0, svar: [[], []] });
export const allaKort = (skor: readonly Sko[], tva = false) => ny(blanda(skor, SVEP_ANTAL), tva);
/** Skor man redan har svarat på ligger inte i högen, så man kan sluta mitt i och fortsätta en annan dag. */
export const nyaKort = (skor: readonly Sko[], svep: readonly Svepsvar[]) => ny(blanda(skor.filter((s) => !svep.some((x) => x.handle === s.handle)), SVEP_ANTAL), false);

const byt = (o: Omgang, mina: readonly boolean[]): Omgang => ({ ...o, svar: o.person ? [o.svar[0], mina] : [mina, o.svar[1]] });
export const mina = (o: Omgang) => o.svar[o.person];
export const svara = (o: Omgang, ja: boolean) => (mina(o).length < o.hog.length ? byt(o, [...mina(o), ja]) : o);
export const angra = (o: Omgang) => byt(o, mina(o).slice(0, -1));
export const lamnaOver = (o: Omgang): Omgang => ({ ...o, person: 1 });

/** svep: ett kort till. byt: den första är klar och ska lämna över telefonen. */
export const fas = (o: Omgang): "svep" | "byt" | "klar" => (mina(o).length < o.hog.length ? "svep" : o.tva && !o.person ? "byt" : "klar");
export const badaGillade = (o: Omgang) => o.hog.filter((_, i) => o.svar[0][i] && o.svar[1][i]);
