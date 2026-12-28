"use client";

/** Skriver filter och val i adressen, så att sidan går att dela och ladda om. Lägger inte till något i historiken. */
export const skrivFraga = (q: string) => window.history.replaceState(null, "", q ? `?${q}` : location.pathname);

/** Samma sak, men som ett eget steg. Bakåt i webbläsaren går till förra frågan. */
export const skrivSteg = (q: string) => window.history.pushState(null, "", q ? `?${q}` : location.pathname);
