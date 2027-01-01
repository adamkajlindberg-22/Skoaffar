import { exempelskor, latt, type Helsko, type Sko } from "@kardua/shopify";
import { useSyncExternalStore } from "react";
import { skapaForrad, useForrad } from "./forrad";
import { adress, hamta, Serverfel } from "./server";
import { sprak } from "./texter";

/* Senast hämtade skor sparas, så att butiken går att bläddra i även på tunnelbanan. */
const skoforrad = skapaForrad<{ skor: Sko[] }>("skor.v1", { skor: [] }, (f) => ({ skor: Array.isArray(f.skor) ? f.skor.filter((s) => typeof s?.handle === "string" && Array.isArray(s.storlekar) && !!s.bilder) : [] }));
/* Exempelskorna i appen är bara till för den som bygger den. Med en butik är det butikens skor som gäller, även när de inte har kommit än. */
const provskor = exempelskor.map(latt);
const valda = (skor: Sko[]) => (adress ? skor : provskor);

export const useSkor = (): Sko[] => valda(useForrad(skoforrad, (f) => f.skor));
export const allaSkor = (): Sko[] => valda(skoforrad.las().skor);
export const finnSko = (handle: string | null | undefined): Sko | null => allaSkor().find((s) => s.handle === handle) ?? null;

/** Hur det går att hämta skorna. Spelar bara roll innan de första har kommit. */
export type Skolage = "hamtar" | "fel" | "klart";
let lage: Skolage = adress ? "hamtar" : "klart";
const lyssnare = new Set<() => void>();
const satt = (ny: Skolage) => { if (ny !== lage) { lage = ny; lyssnare.forEach((f) => f()); } };
const lyssna = (f: () => void) => { lyssnare.add(f); return () => void lyssnare.delete(f); };
export const useSkolage = () => useSyncExternalStore(lyssna, () => lage, () => lage);

let pagar: Promise<void> | null = null;
/** Hämtar butikens skor. Misslyckas det ligger de gamla kvar. */
export const uppdateraSkor = (): Promise<void> => (pagar ??= las().finally(() => { pagar = null; }));
async function las(): Promise<void> {
  if (!adress) return;
  if (lage === "fel") satt("hamtar");
  try {
    const { skor } = await hamta<{ skor: Sko[] }>(`/api/skor/${sprak}`, {}, 20_000);
    if (!Array.isArray(skor)) throw new Serverfel(0);
    /* Oftast har inget hänt sedan sist. Då ligger skorna kvar, och ingen skärm ritas om. */
    if (JSON.stringify(skor) !== JSON.stringify(skoforrad.las().skor)) skoforrad.skriv({ skor });
    satt("klart");
  } catch {
    satt("fel");
  }
}
/** Första gången appen öppnas finns inga skor att visa. Då får de inte vänta. */
export const hamtaForstaSkorna = () => { if (adress && !skoforrad.las().skor.length) void uppdateraSkor(); };

const hela = new Map<string, Helsko>(adress ? [] : exempelskor.map((s) => [s.handle, s]));
const oppnare = new Set<() => void>();
export const sparadHelsko = (handle: string): Helsko | null => hela.get(handle) ?? null;
export const lyssnaHela = (f: () => void) => { oppnare.add(f); return () => void oppnare.delete(f); };
/** Texten, alla foton och tillverkaren. Hämtas när skon öppnas. Svarar om de finns efteråt. */
export async function hamtaHelsko(handle: string): Promise<boolean> {
  if (!adress || hela.has(handle)) return hela.has(handle);
  try {
    const { sko } = await hamta<{ sko: Helsko }>(`/api/skor/${sprak}/${encodeURIComponent(handle)}`);
    if (sko?.handle !== handle) return false;
    if (hela.size > 40) hela.clear();
    hela.set(handle, sko);
    oppnare.forEach((f) => f());
    return true;
  } catch { return false; }
}
