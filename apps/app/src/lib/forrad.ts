import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

/** Ett förråd i telefonen. Fungerar utan nät och utan konto. Samma form som sajtens src/lib/lager.ts. */
export interface Forrad<T> {
  las: () => T;
  skriv: (andra: T | ((nu: T) => T)) => void;
  lyssna: (f: () => void) => () => void;
  ladda: () => Promise<void>;
}

const forraden: { ladda: () => Promise<void> }[] = [];
let igang = false;
/** Läser allt sparat innan första skärmen visas, så att hyllan aldrig blinkar till som tom. */
export function laddaForraden() {
  igang = true;
  return Promise.all(forraden.map((f) => f.ladda()));
}

export function skapaForrad<T extends object>(nyckel: string, start: T): Forrad<T> {
  const full = `kardua.${nyckel}`;
  const lyssnare = new Set<() => void>();
  let varde = start;
  let laddat: Promise<void> | null = null;
  let ko: Promise<unknown> = Promise.resolve();

  const forrad: Forrad<T> = {
    las: () => varde,
    skriv(andra) {
      varde = typeof andra === "function" ? (andra as (nu: T) => T)(varde) : andra;
      const text = JSON.stringify(varde);
      /* En skrivning i taget, annars kan en äldre hinna landa sist. Fullt minne ska inte fälla appen. */
      ko = ko.then(() => AsyncStorage.setItem(full, text)).catch(() => {});
      lyssnare.forEach((f) => f());
    },
    lyssna(f) {
      lyssnare.add(f);
      return () => void lyssnare.delete(f);
    },
    ladda: () =>
      (laddat ??= AsyncStorage.getItem(full)
        .then((text) => {
          const last = text ? (JSON.parse(text) as Partial<T>) : null;
          if (last && typeof last === "object") varde = { ...start, ...last };
          lyssnare.forEach((f) => f());
        })
        .catch(() => {})),
  };
  forraden.push(forrad);
  /* Skärmarna läses in först när de behövs. Ett förråd som bara en av dem använder kan komma till efter starten. */
  if (igang) void forrad.ladda();
  return forrad;
}

export const useForrad = <T,>(f: Forrad<T>): T => useSyncExternalStore(f.lyssna, f.las, f.las);
