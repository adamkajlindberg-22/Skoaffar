import type { Syssla } from "@kardua/passform";
import { idag } from "./datum";
import { skapaForrad, useForrad } from "./forrad";

export { arVardmaterial, raknasSomVard, syslor, sysslaFor, vardmaterial, type Syssla, type Vardmaterial } from "@kardua/passform";

/** Krämen ska torka i tio minuter innan man borstar. Det är steg tre. */
export const TORKTID = 10 * 60_000;
export const harKlocka = (syssla: Syssla, steg: number) => syssla === "kram" && steg === 3;

/** Tiden som är kvar som 9:05, avrundat uppåt så att klockan börjar på 10:00 och slutar på 0:00. */
export function visaTid(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Guiden ligger kvar om man lämnar sidan medan krämen torkar, men inte till nästa dag. */
export interface Pagaende {
  dag: string;
  /** Vilken sko och syssla det gäller. */
  nyckel: string | null;
  gjort: number[];
  /** När de tio minuterna är slut, i millisekunder. */
  slutar: number | null;
  /** Telefonen har lovat att säga till. */
  bokad: boolean;
}
const tomt: Pagaende = { dag: "", nyckel: null, gjort: [], slutar: null, bokad: false };
export const vardforrad = skapaForrad<Pagaende>("vard.v1", tomt);
export const borjaOm = () => vardforrad.skriv(tomt);

/** Bara det som hör till just den här skon och sysslan. */
const min = (p: Pagaende, nyckel: string): Pagaende => (p.nyckel === nyckel && p.dag === idag() ? p : { ...tomt, dag: idag(), nyckel });
export const usePagaende = (nyckel: string): Pagaende => min(useForrad(vardforrad), nyckel);
export const andraPagaende = (nyckel: string, andra: (p: Pagaende) => Partial<Pagaende>) =>
  vardforrad.skriv((p) => {
    const nu = min(p, nyckel);
    return { ...nu, ...andra(nu) };
  });
