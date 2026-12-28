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

/** `stada` lagar det som lästs in, när en äldre version kan ha skrivit det. */
export function skapaForrad<T extends object>(nyckel: string, start: T, stada: (v: T) => T = (v) => v): Forrad<T> {
  const full = `kardua.${nyckel}`;
  const lyssnare = new Set<() => void>();
  let varde = start;
  let laddat: Promise<void> | null = null;
  let sparat: T = start;
  let sparas = false;

  /* En skrivning i taget, annars kan en äldre hinna landa sist. Det som ändras under tiden kommer med i nästa, så tio snabba tryck blir två skrivningar. */
  async function spara() {
    if (sparas) return;
    sparas = true;
    await null;
    while (sparat !== varde) {
      sparat = varde;
      /* Fullt minne ska inte fälla appen. */
      await AsyncStorage.setItem(full, JSON.stringify(varde)).catch(() => {});
    }
    sparas = false;
  }

  const forrad: Forrad<T> = {
    las: () => varde,
    skriv(andra) {
      const nytt = typeof andra === "function" ? (andra as (nu: T) => T)(varde) : andra;
      if (nytt === varde) return;
      varde = nytt;
      void spara();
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
          if (!last || typeof last !== "object") return;
          varde = sparat = stada({ ...start, ...last });
          lyssnare.forEach((f) => f());
        })
        .catch(() => {})),
  };
  forraden.push(forrad);
  /* Skärmarna läses in först när de behövs. Ett förråd som bara en av dem använder kan komma till efter starten. */
  if (igang) void forrad.ladda();
  return forrad;
}

/** Hela förrådet, eller bara en del av det. Med en del ritas skärmen om först när just den delen har bytts ut. */
export function useForrad<T>(f: Forrad<T>): T;
export function useForrad<T, D>(f: Forrad<T>, del: (v: T) => D): D;
export function useForrad<T, D>(f: Forrad<T>, del?: (v: T) => D): T | D {
  const las = () => (del ? del(f.las()) : f.las());
  return useSyncExternalStore(f.lyssna, las, las);
}
