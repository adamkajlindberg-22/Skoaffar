import { sammanfatta, type Timme, type Vaderlage } from "@kardua/passform";
import { useEffect, useState } from "react";
import { egetVader, franMet, type Dagsvader } from "./dagens";
import { idag } from "./datum";
import { skapaForrad, useForrad } from "./forrad";
import { kundforrad, useEgetVader, useStad } from "./kund";
import { adress, hamta } from "./server";
import type { Stad } from "./stader";

interface Sparat { stad: Stad | null; dag: string; timmar: Timme[]; hamtat: number }
const vaderforrad = skapaForrad<Sparat>("vader.v1", { stad: null, dag: "", timmar: [], hamtat: 0 });
const TIMME = 3_600_000;

/** Prognosen för i dag om den redan finns i telefonen. Gårdagens väder används aldrig. */
export function sparatVader(stad: Stad | null, dag = idag(), s = vaderforrad.las()): Dagsvader | null {
  if (!stad || s.stad !== stad || s.dag !== dag) return null;
  const dagen = sammanfatta(s.timmar);
  return dagen && franMet(dagen, s.timmar);
}

/** Hämtar vädret en gång i timmen som mest. Svarar falskt när det inte gick. */
export async function hamtaVader(stad: Stad): Promise<boolean> {
  const s = vaderforrad.las();
  if (s.stad === stad && s.dag === idag() && Date.now() - s.hamtat < TIMME) return true;
  try {
    const { dag, timmar } = await hamta<{ dag: string; timmar: Timme[] }>(`/api/vader?stad=${stad}`);
    if (!sammanfatta(timmar)) return false;
    vaderforrad.skriv({ stad, dag, timmar, hamtat: Date.now() });
    return true;
  } catch {
    return false;
  }
}

export type Vaderval = { lage: "stad" } | { lage: "hamtar" } | { lage: "valj"; fel: boolean } | { lage: "klart"; vader: Dagsvader; dag: string };

/** Vädret för Dagens skor. Med server hämtas det för staden, annars väljer kunden själv. */
export function useDagensVader(): Vaderval {
  const stad = useStad();
  const eget = useEgetVader();
  const s = useForrad(vaderforrad);
  const [fel, sattFel] = useState<Stad | null>(null);
  const dag = idag();
  useEffect(() => {
    if (!adress || !stad) return;
    let gammal = false;
    hamtaVader(stad).then((ok) => { if (!gammal) sattFel(ok ? null : stad); });
    return () => { gammal = true; };
  }, [stad]);
  const met = adress ? sparatVader(stad, dag, s) : null;
  if (met) return { lage: "klart", vader: met, dag };
  if (eget?.dag === dag) return { lage: "klart", vader: egetVader(eget.lage), dag };
  if (!adress) return { lage: "valj", fel: false };
  if (!stad) return { lage: "stad" };
  return fel === stad ? { lage: "valj", fel: true } : { lage: "hamtar" };
}

export const valjStad = (stad: Stad) => kundforrad.skriv((k) => ({ ...k, stad }));
export const valjVader = (lage: Vaderlage | null) => kundforrad.skriv((k) => ({ ...k, egetVader: lage && { dag: idag(), lage } }));
