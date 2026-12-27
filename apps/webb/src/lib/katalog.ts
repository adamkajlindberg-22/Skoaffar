"use client";

import type { Sko } from "@kardua/shopify";

let hamtade: Promise<Sko[]> | null = null;
/** Alla skor, hämtade en gång per besök och först när någon söker eller öppnar korgen. */
export const katalog = () =>
  (hamtade ??= fetch("/api/skor").then(async (r) => {
    if (!r.ok) throw new Error(String(r.status));
    return ((await r.json()) as { skor: Sko[] }).skor;
  }).catch((e) => { hamtade = null; throw e; }));
