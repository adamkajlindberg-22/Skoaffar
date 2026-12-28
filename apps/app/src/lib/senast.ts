import { useSyncExternalStore } from "react";

/* Skorna man nyss tittade på, senast först. Ligger bara i minnet och glöms när appen stängs, som på sajten. */
let skor: readonly string[] = [];
const lyssnare = new Set<() => void>();
export const nyss = () => skor;
export function sag(handle: string) {
  if (skor[0] === handle) return;
  skor = [handle, ...skor.filter((h) => h !== handle)].slice(0, 8);
  for (const f of lyssnare) f();
}
const lyssna = (f: () => void) => { lyssnare.add(f); return () => { lyssnare.delete(f); }; };
export const useNyss = () => useSyncExternalStore(lyssna, nyss, nyss);
