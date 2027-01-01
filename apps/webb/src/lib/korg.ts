"use client";

import type { Korg, Korgrad } from "@kardua/shopify";
import { useEffect } from "react";
import { skapaForrad, useForrad } from "./lager";

export type Korgfel = "hamta" | "korg" | "slut" | "farre" | "kassa" | "slutrad";
interface Korglage {
  korg: Korg | null;
  oppen: boolean;
  jobbar: boolean;
  /** Det kunden väntar på. Svarar butiken långsamt står det vad som händer, i stället för att korgen ser tom ut. */
  vantar: "lagger" | "oppnar" | null;
  fel: Korgfel | null;
  hamtad: boolean;
}

/** Korgen bor på servern. Här ligger bara det som visas just nu. */
const helRad = (r: Korgrad) => typeof r?.id === "string" && typeof r.pris?.belopp === "number" && typeof r.antal === "number" && !!r.detalj;
/** En sparad korg som inte går att läsa hämtas om från servern. */
const helKorg = (k: Korg) => Array.isArray(k.rader) && k.rader.every(helRad) && typeof k.summa?.belopp === "number";
export const korgforrad = skapaForrad<Korglage>("korg.v1", { korg: null, oppen: false, jobbar: false, vantar: null, fel: null, hamtad: false }, false, ["oppen", "jobbar", "vantar", "fel"], (k) => (k.korg && !helKorg(k.korg) ? { ...k, korg: null } : k));

/** Det som följde med till kassan. Används på tacksidan när köpet är klart. */
export const kopforrad = skapaForrad<{ rader: Korgrad[]; klara: Korgrad[] }>("kop.v1", { rader: [], klara: [] }, false, [], (k) => ({ rader: k.rader.filter(helRad), klara: k.klara.filter(helRad) }));

const adress = (vag: string) => `${vag}?sprak=${document.documentElement.lang === "en" ? "en" : "sv"}`;

let senaste = 0;
async function anropa(metod: "GET" | "POST" | "PATCH", kropp?: object): Promise<boolean> {
  /* Hinner kunden ändra något innan ett äldre svar har kommit gäller bara det nya. */
  const min = ++senaste;
  const skriv = (nytt: Partial<Korglage>) => { if (min === senaste) korgforrad.skriv((k) => ({ ...k, ...nytt, jobbar: false, vantar: null, hamtad: true })); };
  /* Att korgen hämtas märks inte. Köpknappen ska gå att trycka på direkt. */
  korgforrad.skriv((k) => ({ ...k, jobbar: metod !== "GET", vantar: metod === "POST" ? "lagger" : null, fel: null }));
  try {
    const svar = await fetch(adress("/api/korg"), { method: metod, headers: kropp ? { "Content-Type": "application/json" } : undefined, body: kropp ? JSON.stringify(kropp) : undefined });
    const { korg = null, fel } = (await svar.json().catch(() => ({}))) as { korg?: Korg | null; fel?: string };
    if (!svar.ok) { skriv({ fel: fel === "slut" || fel === "farre" ? fel : metod === "GET" ? "hamta" : "korg" }); return false; }
    /* En ändrad korg är inte den som följde med till kassan. Annars kunde en tömd korg se ut som ett köp. */
    if (metod !== "GET") kopforrad.skriv((k) => ({ ...k, rader: [] }));
    skriv({ korg, fel: korg?.varning ?? null });
    return korg?.varning !== "slut";
  } catch {
    skriv({ fel: metod === "GET" ? "hamta" : "korg" });
    return false;
  }
}

export const hamtaKorg = () => anropa("GET");

export async function laggIKorgen(variantId: string, antal = 1): Promise<boolean> {
  korgforrad.skriv((k) => ({ ...k, oppen: true }));
  return anropa("POST", { variantId, antal });
}
export const andraAntal = (radId: string, antal: number, variantId?: string) => anropa("PATCH", { radId, antal, variantId });

/** Till Shopifys kassa, på kundens språk. Är kunden inloggad är uppgifterna redan ifyllda där. */
export async function tillKassan(rader: Korgrad[]): Promise<void> {
  korgforrad.skriv((k) => ({ ...k, jobbar: true, vantar: "oppnar", fel: null }));
  try {
    const svar = await fetch(adress("/api/kassa"), { method: "POST" });
    const { kassa, korg, fel } = (await svar.json()) as { kassa?: string; korg?: Korg | null; fel?: string };
    if (kassa) { kopforrad.skriv({ rader, klara: [] }); location.assign(kassa); return; }
    korgforrad.skriv((k) => ({ ...k, ...(korg !== undefined && { korg }), jobbar: false, vantar: null, fel: fel === "slutrad" ? fel : fel === "tom" ? null : "kassa" }));
  } catch {
    korgforrad.skriv((k) => ({ ...k, jobbar: false, vantar: null, fel: "kassa" }));
  }
}

let hamtning = false;
export function useKorg() {
  const lage = useForrad(korgforrad);
  useEffect(() => {
    if (hamtning) return;
    hamtning = true;
    void anropa("GET");
    /* Kommer kunden tillbaka från kassan med bakåtknappen står sidan som den lämnades. Då hämtas korgen om. */
    addEventListener("pageshow", (e) => { if (e.persisted) void anropa("GET"); });
  }, []);
  return lage;
}
