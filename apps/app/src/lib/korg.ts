import type { Korg, Korgrad } from "@kardua/shopify";
import { useSyncExternalStore } from "react";
import { skapaForrad } from "./forrad";
import { laggPaHyllan } from "./kund";
import { adress, hamta } from "./server";
import { allaSkor, finnSko } from "./skor";

/**
 * Varukorgen. Med server är den Shopifys, samma som på sajten. Utan server ligger den i telefonen
 * och kan bara innehålla exempelskor, som aldrig går att köpa.
 */
type Lokalrad = [variantId: string, antal: number];
const lokal = skapaForrad<{ rader: Lokalrad[] }>("korg.v1", { rader: [] });

export function byggExempelkorg(rader: readonly Lokalrad[], skor = allaSkor()): Korg {
  const klara = rader.flatMap(([variantId, antal]): Korgrad[] => {
    const sko = skor.find((s) => s.storlekar.some((x) => x.variantId === variantId));
    if (!sko) return [];
    return [{ id: variantId, variantId, handle: sko.handle, namn: sko.namn, detalj: sko.rubrik, eu: sko.storlekar.find((x) => x.variantId === variantId)!.eu, antal, pris: sko.pris, bild: sko.bilder.kort, leveransdagar: sko.leveransdagar, leverantor: sko.leverantor }];
  });
  return { id: "exempel", rader: klara, summa: { belopp: klara.reduce((s, r) => s + r.pris.belopp * r.antal, 0), valuta: "SEK" }, kassa: null, exempel: true };
}

interface Lage { korg: Korg | null; jobbar: boolean; fel: boolean }
let lage: Lage = { korg: null, jobbar: false, fel: false };
const lyssnare = new Set<() => void>();
const satt = (ny: Partial<Lage>) => { lage = { ...lage, ...ny }; lyssnare.forEach((f) => f()); };
const lyssna = (f: () => void) => { lyssnare.add(f); return () => void lyssnare.delete(f); };

export const useKorg = () => useSyncExternalStore(lyssna, () => lage, () => lage);
export const antalVaror = (korg: Korg | null) => korg?.rader.reduce((s, r) => s + r.antal, 0) ?? 0;

async function anropa(init?: RequestInit): Promise<boolean> {
  satt({ jobbar: true, fel: false });
  try {
    const { korg } = await hamta<{ korg: Korg | null }>("/api/korg", init && { ...init, headers: { "Content-Type": "application/json" } });
    satt({ korg, jobbar: false });
    return true;
  } catch {
    satt({ jobbar: false, fel: init !== undefined });
    return false;
  }
}
const lokalt = (andra: (rader: Lokalrad[]) => Lokalrad[]) => {
  lokal.skriv((k) => ({ rader: andra(k.rader) }));
  satt({ korg: byggExempelkorg(lokal.las().rader) });
  return true;
};

export const hamtaKorg = async (): Promise<boolean> => (adress ? anropa() : lokalt((r) => r));

export const laggIKorgen = async (variantId: string): Promise<boolean> =>
  adress ? anropa({ method: "POST", body: JSON.stringify({ variantId }) }) : lokalt((r) => (r.some((x) => x[0] === variantId) ? r.map(([v, n]) => [v, v === variantId ? Math.min(10, n + 1) : n]) : [...r, [variantId, 1]]));

export const andraAntal = async (radId: string, antal: number): Promise<boolean> =>
  adress ? anropa({ method: "PATCH", body: JSON.stringify({ radId, antal }) }) : lokalt((r) => r.flatMap(([v, n]): Lokalrad[] => (v !== radId ? [[v, n]] : antal > 0 ? [[v, Math.min(10, antal)]] : [])));

/** Efter köpet ställs skorna på hyllan med texten "På väg". */
export function kopKlart(korg: Korg): void {
  for (const r of korg.rader) {
    if (r.eu === null) continue;
    const sko = finnSko(r.handle);
    laggPaHyllan({ namn: r.namn, handle: r.handle, eu: r.eu, pris: r.pris.belopp, material: sko?.material.ovandel ?? "annat", vader: sko?.vader ?? [], paVag: true });
  }
  satt({ korg: null });
}
