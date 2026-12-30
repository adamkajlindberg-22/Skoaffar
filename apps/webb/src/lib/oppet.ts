"use client";

import { useEffect, useState } from "react";
import { useInloggad } from "./konto";

/** Vad som är igång på servern. Tills svaret har kommit är allt okänt, och då lovar sidan inget. */
export interface Oppet { ai: boolean; konto: boolean; studio: boolean; vader: boolean; bevaka: boolean }

let fraga: Promise<Oppet | null> | null = null;
const hamta = () => (fraga ??= fetch("/api/lage").then((r) => (r.ok ? (r.json() as Promise<Oppet>) : null)).catch(() => null).then((svar) => {
  if (!svar) fraga = null;
  return svar;
}));

export function useOppet(): Oppet | null {
  const [oppet, satt] = useState<Oppet | null>(null);
  useEffect(() => {
    let borta = false;
    void hamta().then((o) => { if (!borta) satt(o); });
    return () => { borta = true; };
  }, []);
  return oppet;
}

/** Utan konto finns en gräns, men bara när det går att skaffa ett. */
export function useFullt(antal: number, grans: number): boolean {
  const oppet = useOppet();
  return !useInloggad() && !!oppet?.konto && antal >= grans;
}
