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
const satt = (ny: Partial<Lage>) => {
  /* Korgen läses varje gång appen tas fram. Är den likadan som förut ska inget ritas om. */
  const korg = ny.korg && JSON.stringify(ny.korg) === JSON.stringify(lage.korg) ? lage.korg : ny.korg;
  const nytt = { ...lage, ...ny, ...(korg !== undefined && { korg }) };
  if (nytt.korg === lage.korg && nytt.jobbar === lage.jobbar && nytt.fel === lage.fel) return;
  lage = nytt;
  lyssnare.forEach((f) => f());
};
const lyssna = (f: () => void) => { lyssnare.add(f); return () => void lyssnare.delete(f); };

export const useKorg = () => useSyncExternalStore(lyssna, () => lage, () => lage);
export const antalVaror = (korg: Korg | null) => korg?.rader.reduce((s, r) => s + r.antal, 0) ?? 0;
/** För skärmar som bara visar hur många varor som ligger i korgen. */
export const useAntalVaror = () => useSyncExternalStore(lyssna, () => antalVaror(lage.korg), () => antalVaror(lage.korg));
export const useKorgenJobbar = () => useSyncExternalStore(lyssna, () => lage.jobbar, () => lage.jobbar);

async function anropa(init?: RequestInit): Promise<boolean> {
  /* Att läsa en korg som redan visas ska inte låsa köpknappen. */
  satt({ jobbar: init !== undefined || !lage.korg, fel: false });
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

/** Utan server ligger korgen i telefonen. Då syns den direkt, i stället för att dyka upp en stund efter starten. */
export const visaSparadKorg = () => { if (!adress) void hamtaKorg(); };
export const hamtaKorg = async (): Promise<boolean> => (adress ? anropa() : lokalt((r) => r));

export const laggIKorgen = async (variantId: string, antal = 1): Promise<boolean> =>
  adress ? anropa({ method: "POST", body: JSON.stringify({ variantId, antal }) }) : lokalt((r) => (r.some((x) => x[0] === variantId) ? r.map(([v, n]) => [v, v === variantId ? Math.min(10, n + antal) : n]) : [...r, [variantId, antal]]));

/** Byter antal eller storlek. Noll tar bort raden. */
export const andraRader = (rader: readonly Lokalrad[], radId: string, antal: number, variantId = radId): Lokalrad[] =>
  rader.flatMap(([v, n]): Lokalrad[] => (v !== radId ? [[v, n]] : antal > 0 ? [[variantId, Math.min(10, antal)]] : []));
export const andraAntal = async (radId: string, antal: number, variantId?: string): Promise<boolean> =>
  adress ? anropa({ method: "PATCH", body: JSON.stringify({ radId, antal, variantId }) }) : lokalt((r) => andraRader(r, radId, antal, variantId));

/** Efter köpet ställs skorna på hyllan med texten "På väg". */
export function kopKlart(korg: Korg): void {
  for (const r of korg.rader) {
    if (r.eu === null) continue;
    const sko = finnSko(r.handle);
    laggPaHyllan({ namn: r.namn, handle: r.handle, eu: r.eu, pris: r.pris.belopp, material: sko?.material.ovandel ?? "annat", vader: sko?.vader ?? [], paVag: true });
  }
  satt({ korg: null });
}
