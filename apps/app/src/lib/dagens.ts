import { behover, valjPar, type Dagslage, type Timme, type Vaderlage, type Vard } from "@kardua/passform";
import type { Hyllsko } from "./kund";
import type { Nyckel } from "./texter";

/** Vädret kunden valt själv har varken timmar eller grader. Då visas inga, i stället för påhittade. */
export interface Dagsvader {
  lage: Vaderlage;
  fran: number | null;
  grader: { min: number; max: number } | null;
  timmar: Timme[] | null;
}
export const franMet = (d: Dagslage, timmar: Timme[]): Dagsvader => ({ lage: d.lage, fran: d.fran, grader: { min: d.min, max: d.max }, timmar });
export const egetVader = (lage: Vaderlage): Dagsvader => ({ lage, fran: null, grader: null, timmar: null });

export interface Dagensval {
  sko: Hyllsko | null;
  vard: Vard | null;
  /** Har skon redan burits i dag? */
  tagen: boolean;
  /** Finns det fler par som klarar vädret? */
  fler: boolean;
}

/** Paret för dagen. Det kunden redan tagit på sig i dag vinner alltid över ett nytt förslag. */
export function valjDagens(hylla: readonly Hyllsko[], lage: Vaderlage, dag: string, hoppade: readonly string[] = []): Dagensval {
  const kvar = hylla.filter((s) => !hoppade.includes(s.id));
  const tagen = hoppade.length ? null : (hylla.findLast((s) => s.burna.includes(dag)) ?? null);
  /* Har man bläddrat förbi alla börjar det om från början. */
  const sko = tagen ?? valjPar(kvar, lage, dag) ?? (hoppade.length ? valjPar(hylla, lage, dag) : null);
  const fler = sko !== null && valjPar(hylla.filter((s) => s.id !== sko.id), lage, dag) !== null;
  return { sko, vard: sko ? behover(sko, dag) : null, tagen: tagen !== null, fler };
}

/** Texten för vädret: nyckeln och, när det börjar under dagen, vilken timme. */
export function vadernyckel({ lage, fran }: Pick<Dagsvader, "lage" | "fran">): { nyckel: Nyckel; tim: number | null } {
  if (fran !== null && fran > 8) return { nyckel: lage === "minusgrader" ? "dagens.snoFran" : lage === "slask" ? "dagens.slaskFran" : "dagens.regnFran", tim: fran };
  return { nyckel: `dagens.idag.${lage}`, tim: null };
}

export const vardnyckel: Record<Vard, Nyckel> = { impregnering: "dagens.behoverImpregnering", kram: "dagens.behoverKram", borste: "dagens.behoverBorste" };

/** Klockan sju de närmaste morgnarna, i telefonens egen tid. */
export function planeraMorgnar(nu: Date, antal = 30, timme = 7): Date[] {
  const forsta = nu.getHours() < timme ? 0 : 1;
  return Array.from({ length: antal }, (_, i) => new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + forsta + i, timme, 0, 0));
}

/** Påminnelsen om öppet köp, klockan nio tre dagar före den sista. Är det mindre än så kvar kommer den nästa morgon. null när det är för sent. */
export function returtid(sista: string, nu = new Date()): Date | null {
  const [ar, man, dag] = sista.split("-").map(Number) as [number, number, number];
  for (const fore of [3, 2, 1, 0]) {
    const tid = new Date(ar, man - 1, dag - fore, 9, 0, 0);
    if (tid > nu) return tid;
  }
  return null;
}
