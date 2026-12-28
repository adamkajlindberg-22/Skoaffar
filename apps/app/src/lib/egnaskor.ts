import { t } from "./texter";

/** Verktygen för skor man redan har. Samma ordning och samma ord som på sajten, se apps/webb/src/lib/verktygsok.ts. */
export const egnaVerktyg = ["packa", "snorningen", "skovard", "laga", "provrundan"] as const;
export type Eget = (typeof egnaVerktyg)[number];

/* "Klack", "prova" och "storlek" är oftast ett önskemål om en ny sko. */
const tvetydiga = new Set(["klack", "heel", "prova", "hemma", "try", "home", "storlek", "size", "sko", "skor", "skorna", "shoe", "shoes", "skon"]);
/* Bokstäverna skrivs ut, för alla telefoner förstår inte \p{L}. */
const delar = (s: string) => s.toLowerCase().split(/[^a-zåäöéü\d]+/).filter((o) => o.length > 2);
const orden = (n: Eget) => `${t(`sokning.verktygsnamn.${n}`)} ${t(`sokning.verktygsord.${n}`)}`;

/** Den som skriver att hälen glider har redan skor. Hela ordet måste stämma, annars gissar vi fel. */
export function forEgnaSkor(text: string, ord: (namn: Eget) => string = orden): Eget[] {
  const skrivna = new Set(delar(text).filter((s) => !tvetydiga.has(s)));
  return egnaVerktyg.filter((n) => delar(ord(n)).some((o) => skrivna.has(o))).slice(0, 2);
}
