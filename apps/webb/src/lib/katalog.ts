"use client";

import type { Sko } from "@kardua/shopify";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Urval } from "./kort";

type Lage = "hamtar" | "fel" | readonly Sko[];
const hamtade = new Map<string, Promise<Sko[]>>(), lagen = new Map<string, Lage>();
const lyssnare = new Set<() => void>();
const lyssna = (f: () => void) => { lyssnare.add(f); return () => { lyssnare.delete(f); }; };
const satt = (sprak: string, lage: Lage) => { lagen.set(sprak, lage); for (const f of lyssnare) f(); };
const vanta = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Ett dåligt nät är oftast bättre om en stund. Därför provar vi tre gånger innan vi ger upp. */
async function hamta(sprak: string): Promise<Sko[]> {
  for (const paus of [900, 2500, 0]) {
    try {
      const r = await fetch(`/api/skor/${sprak}`);
      if (r.ok) return ((await r.json()) as { skor: Sko[] }).skor;
      if (r.status < 500) break;
    } catch { /* Provas igen. */ }
    if (paus) await vanta(paus);
  }
  throw new Error("skorna");
}

/** Alla skor, hämtade en gång per besök och först när någon behöver dem. */
export function katalog(sprak = document.documentElement.lang === "en" ? "en" : "sv"): Promise<Sko[]> {
  const finns = hamtade.get(sprak);
  if (finns) return finns;
  satt(sprak, "hamtar");
  const ny = hamta(sprak).then((skor) => { satt(sprak, skor); return skor; }, (e: unknown) => { hamtade.delete(sprak); satt(sprak, "fel"); throw e; });
  hamtade.set(sprak, ny);
  return ny;
}

export interface Skorna {
  skor: Sko[];
  /** Alla är här. Tills dess får verktyget inte säga att något saknas. */
  hela: boolean;
  /** Resten gick inte att hämta. De första finns kvar. */
  fel: boolean;
  igen: () => void;
}

/**
 * Skorna i ett verktyg. Sidan kommer med de första, och resten hämtas när den är framme, så att den visas direkt hur stort sortimentet än är.
 * De första ligger kvar först, så att inget flyttar sig när resten kommer.
 */
export function useSkor({ skor, fler }: Urval): Skorna {
  const sprak = useLocale();
  const lage = useSyncExternalStore(lyssna, () => lagen.get(sprak) ?? "hamtar", () => "hamtar" as const);
  useEffect(() => { if (fler) katalog(sprak).catch(() => { /* Läget säger att det gick fel. */ }); }, [fler, sprak]);
  return useMemo(() => {
    const igen = () => { katalog(sprak).catch(() => {}); };
    if (!fler || typeof lage === "string") return { skor, hela: !fler, fel: fler && lage === "fel", igen };
    const forst = new Set(skor.map((s) => s.handle));
    return { skor: [...skor, ...lage.filter((s) => !forst.has(s.handle))], hela: true, fel: false, igen };
  }, [skor, fler, lage, sprak]);
}
