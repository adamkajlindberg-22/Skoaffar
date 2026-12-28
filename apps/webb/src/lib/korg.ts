"use client";

import type { Korg, Korgrad } from "@kardua/shopify";
import { useEffect } from "react";
import { skapaForrad, useForrad } from "./lager";

interface Korglage {
  korg: Korg | null;
  oppen: boolean;
  jobbar: boolean;
  fel: boolean;
  hamtad: boolean;
}

/** Korgen bor på servern. Här ligger bara det som visas just nu. */
const helRad = (r: Korgrad) => typeof r?.id === "string" && typeof r.pris?.belopp === "number" && typeof r.antal === "number" && !!r.detalj;
/** En sparad korg som inte går att läsa hämtas om från servern. */
const helKorg = (k: Korg) => Array.isArray(k.rader) && k.rader.every(helRad) && typeof k.summa?.belopp === "number";
export const korgforrad = skapaForrad<Korglage>("korg.v1", { korg: null, oppen: false, jobbar: false, fel: false, hamtad: false }, false, ["oppen", "jobbar", "fel"], (k) => (k.korg && !helKorg(k.korg) ? { ...k, korg: null } : k));

/** Det som följde med till kassan. Används på tacksidan när köpet är klart. */
export const kopforrad = skapaForrad<{ rader: Korgrad[]; klara: Korgrad[] }>("kop.v1", { rader: [], klara: [] }, false, [], (k) => ({ rader: k.rader.filter(helRad), klara: k.klara.filter(helRad) }));

let senaste = 0;
async function anropa(metod: "GET" | "POST" | "PATCH", kropp?: object): Promise<boolean> {
  /* Hinner kunden ändra något innan ett äldre svar har kommit gäller bara det nya. */
  const min = ++senaste;
  const skriv = (nytt: Partial<Korglage>) => { if (min === senaste) korgforrad.skriv((k) => ({ ...k, ...nytt, jobbar: false, hamtad: true })); };
  /* Att korgen hämtas märks inte. Köpknappen ska gå att trycka på direkt. */
  korgforrad.skriv((k) => ({ ...k, jobbar: metod !== "GET", fel: false }));
  try {
    const svar = await fetch("/api/korg", { method: metod, headers: kropp ? { "Content-Type": "application/json" } : undefined, body: kropp ? JSON.stringify(kropp) : undefined });
    if (!svar.ok) throw new Error(String(svar.status));
    const { korg } = (await svar.json()) as { korg: Korg | null };
    skriv({ korg });
    return true;
  } catch {
    skriv({ fel: true });
    return false;
  }
}

export async function laggIKorgen(variantId: string, antal = 1): Promise<boolean> {
  korgforrad.skriv((k) => ({ ...k, oppen: true }));
  return anropa("POST", { variantId, antal });
}
export const andraAntal = (radId: string, antal: number, variantId?: string) => anropa("PATCH", { radId, antal, variantId });

let hamtning = false;
export function useKorg() {
  const lage = useForrad(korgforrad);
  useEffect(() => {
    if (hamtning) return;
    hamtning = true;
    void anropa("GET");
  }, []);
  return lage;
}
