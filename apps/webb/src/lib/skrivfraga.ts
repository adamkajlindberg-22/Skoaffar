"use client";

/** Skriver filter och val i adressen, så att sidan går att dela och ladda om. Lägger inte till något i historiken. */
export const skrivFraga = (q: string) => window.history.replaceState(null, "", q ? `?${q}` : location.pathname);
