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
export const korgforrad = skapaForrad<Korglage>("korg.v1", { korg: null, oppen: false, jobbar: false, fel: false, hamtad: false });

/** Det som följde med till kassan. Används på tacksidan när köpet är klart. */
export const kopforrad = skapaForrad<{ rader: Korgrad[]; klara: Korgrad[] }>("kop.v1", { rader: [], klara: [] });

async function anropa(metod: "GET" | "POST" | "PATCH", kropp?: object): Promise<boolean> {
  korgforrad.skriv((k) => ({ ...k, jobbar: true, fel: false }));
  try {
    const svar = await fetch("/api/korg", { method: metod, headers: kropp ? { "Content-Type": "application/json" } : undefined, body: kropp ? JSON.stringify(kropp) : undefined });
    if (!svar.ok) throw new Error(String(svar.status));
    const { korg } = (await svar.json()) as { korg: Korg | null };
    korgforrad.skriv((k) => ({ ...k, korg, jobbar: false, hamtad: true }));
    return true;
  } catch {
    korgforrad.skriv((k) => ({ ...k, jobbar: false, fel: true, hamtad: true }));
    return false;
  }
}

export async function laggIKorgen(variantId: string): Promise<boolean> {
  korgforrad.skriv((k) => ({ ...k, oppen: true }));
  return anropa("POST", { variantId });
}
export const andraAntal = (radId: string, antal: number, variantId?: string) => anropa("PATCH", { radId, antal, variantId });

let hamtning = false;
export function useKorg() {
  const lage = useForrad(korgforrad);
  useEffect(() => {
    if (hamtning) return;
    hamtning = true;
    korgforrad.skriv((k) => ({ ...k, oppen: false, jobbar: false, fel: false }));
    void anropa("GET");
  }, []);
  return lage;
}
