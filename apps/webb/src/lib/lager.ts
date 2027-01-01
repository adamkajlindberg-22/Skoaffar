"use client";

import { useSyncExternalStore } from "react";

/** Ett litet förråd i webbläsaren. Fungerar utan konto och lämnar aldrig enheten förrän kunden loggar in. */
export interface Forrad<T> {
  las: () => T;
  skriv: (andra: T | ((nu: T) => T)) => void;
  lyssna: (f: () => void) => () => void;
  /** Falskt när det som skrevs senast bara finns i minnet, för att webbläsaren inte hade plats. */
  fast: () => boolean;
  start: T;
}

/** Sant när webbläsaren vägrade spara: fullt minne eller avstängd lagring. Då måste sidan säga det. */
const nekade = new Set<string>();
const nekadLyssnare = new Set<() => void>();
const sattNekad = (nyckel: string, v: boolean) => { if (v !== nekade.has(nyckel)) { if (v) nekade.add(nyckel); else nekade.delete(nyckel); nekadLyssnare.forEach((f) => f()); } };
export const useSparfel = (): boolean => useSyncExternalStore((f) => { nekadLyssnare.add(f); return () => nekadLyssnare.delete(f); }, () => nekade.size > 0, () => false);

/**
 * `besok` glöms när fliken stängs. Det räcker för det man håller på med just nu.
 * `stada` lagar det som lästs in, när äldre eller trasiga uppgifter kan finnas kvar.
 * `flikens` gäller bara fliken man står i: att korgen är öppen här ska inte öppna den i alla andra flikar.
 */
export function skapaForrad<T extends object>(nyckel: string, start: T, besok = false, flikens: readonly (keyof T)[] = [], stada: (v: T) => T = (v) => v): Forrad<T> {
  const minne = () => (besok ? sessionStorage : localStorage);
  let varde: T | null = null;
  const lyssnare = new Set<() => void>();
  const full = `kardua.${nyckel}`;

  const fran = (text: string | null): T => {
    if (!text) return start;
    try {
      const last = JSON.parse(text) as Partial<T>;
      if (!last || typeof last !== "object") return start;
      const hel = { ...start, ...last, ...Object.fromEntries(flikens.map((k) => [k, start[k]])) };
      /* En lista som blivit något annat får inte fälla sidan. Den börjar om, och resten finns kvar. */
      for (const [k, v] of Object.entries(start)) if (Array.isArray(v)) { const l: unknown = hel[k as keyof T]; Object.assign(hel, { [k]: Array.isArray(l) ? l.filter((x) => x !== null && x !== undefined) : v }); }
      return stada(hel);
    } catch {
      return start;
    }
  };
  const las = () => {
    if (varde === null) {
      try { varde = fran(minne().getItem(full)); } catch { varde = start; }
    }
    return varde;
  };
  const ropa = () => lyssnare.forEach((f) => f());
  const annanFlik = (e: StorageEvent) => {
    if (e.key !== full) return;
    const har = las();
    varde = { ...fran(e.newValue), ...Object.fromEntries(flikens.map((k) => [k, har[k]])) };
    ropa();
  };

  return {
    start,
    las,
    fast: () => !nekade.has(full),
    skriv(andra) {
      varde = typeof andra === "function" ? (andra as (nu: T) => T)(las()) : andra;
      /* Privat läge eller fullt minne: valet gäller ändå tills sidan stängs. */
      try {
        minne().setItem(full, JSON.stringify(Object.fromEntries(Object.entries(varde).filter(([k]) => !flikens.includes(k as keyof T)))));
        if (!besok) sattNekad(full, false);
      } catch { if (!besok) sattNekad(full, true); }
      ropa();
    },
    lyssna(f) {
      lyssnare.add(f);
      if (lyssnare.size === 1) window.addEventListener("storage", annanFlik);
      return () => {
        lyssnare.delete(f);
        if (!lyssnare.size) window.removeEventListener("storage", annanFlik);
      };
    },
  };
}

export const useForrad = <T,>(f: Forrad<T>): T => useSyncExternalStore(f.lyssna, f.las, () => f.start);

const tomt = () => () => {};
/** Falskt på servern och i första ritningen, sant när webbläsaren tagit över. */
export const useArKlient = (): boolean => useSyncExternalStore(tomt, () => true, () => false);
