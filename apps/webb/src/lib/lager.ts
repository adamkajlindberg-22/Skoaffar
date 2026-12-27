"use client";

import { useSyncExternalStore } from "react";

/** Ett litet förråd i webbläsaren. Fungerar utan konto och lämnar aldrig enheten förrän kunden loggar in. */
export interface Forrad<T> {
  las: () => T;
  skriv: (andra: T | ((nu: T) => T)) => void;
  lyssna: (f: () => void) => () => void;
  start: T;
}

export function skapaForrad<T extends object>(nyckel: string, start: T): Forrad<T> {
  let varde: T | null = null;
  const lyssnare = new Set<() => void>();
  const full = `kardua.${nyckel}`;

  const fran = (text: string | null): T => {
    if (!text) return start;
    try {
      const last = JSON.parse(text) as Partial<T>;
      return last && typeof last === "object" ? { ...start, ...last } : start;
    } catch {
      return start;
    }
  };
  const las = () => {
    if (varde === null) {
      try { varde = fran(localStorage.getItem(full)); } catch { varde = start; }
    }
    return varde;
  };
  const ropa = () => lyssnare.forEach((f) => f());

  return {
    start,
    las,
    skriv(andra) {
      varde = typeof andra === "function" ? (andra as (nu: T) => T)(las()) : andra;
      /* Privat läge eller fullt minne: valet gäller ändå tills sidan stängs. */
      try { localStorage.setItem(full, JSON.stringify(varde)); } catch {}
      ropa();
    },
    lyssna(f) {
      lyssnare.add(f);
      const annanFlik = (e: StorageEvent) => {
        if (e.key !== full) return;
        varde = fran(e.newValue);
        ropa();
      };
      if (lyssnare.size === 1) window.addEventListener("storage", annanFlik);
      return () => {
        lyssnare.delete(f);
        window.removeEventListener("storage", annanFlik);
      };
    },
  };
}

export const useForrad = <T,>(f: Forrad<T>): T => useSyncExternalStore(f.lyssna, f.las, () => f.start);

const tomt = () => () => {};
/** Falskt på servern och i första ritningen, sant när webbläsaren tagit över. */
export const useArKlient = (): boolean => useSyncExternalStore(tomt, () => true, () => false);
