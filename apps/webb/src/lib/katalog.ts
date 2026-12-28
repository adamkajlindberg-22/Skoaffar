"use client";

import type { Sko } from "@kardua/shopify";
import { useLocale } from "next-intl";
import { useEffect, useSyncExternalStore } from "react";
import type { Urval } from "./kort";

const hamtade = new Map<string, Promise<Sko[]>>(), klara = new Map<string, Sko[]>();
const lyssnare = new Set<() => void>();
const lyssna = (f: () => void) => { lyssnare.add(f); return () => { lyssnare.delete(f); }; };

/** Alla skor, hämtade en gång per besök och först när någon behöver dem. */
export function katalog(sprak = document.documentElement.lang === "en" ? "en" : "sv"): Promise<Sko[]> {
  const finns = hamtade.get(sprak);
  if (finns) return finns;
  const ny = fetch(`/api/skor/${sprak}`).then(async (r) => {
    if (!r.ok) throw new Error(String(r.status));
    const { skor } = (await r.json()) as { skor: Sko[] };
    klara.set(sprak, skor);
    for (const f of lyssnare) f();
    return skor;
  }).catch((e: unknown) => { hamtade.delete(sprak); throw e; });
  hamtade.set(sprak, ny);
  return ny;
}

/**
 * Skorna i ett verktyg. Sidan kommer med de första, och resten hämtas när den är framme, så att den visas direkt hur stort sortimentet än är.
 * hela: alla är här. Tills dess får verktyget inte säga att något saknas.
 */
export function useSkor({ skor, fler }: Urval): { skor: Sko[]; hela: boolean } {
  const sprak = useLocale();
  const alla = useSyncExternalStore(lyssna, () => klara.get(sprak) ?? null, () => null);
  useEffect(() => { if (fler) katalog(sprak).catch(() => { /* De första skorna finns kvar. */ }); }, [fler, sprak]);
  return { skor: fler && alla ? alla : skor, hela: !fler || alla !== null };
}
