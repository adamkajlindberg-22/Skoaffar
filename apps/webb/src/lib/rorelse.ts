"use client";

import type { KeyboardEvent } from "react";

/** Pilarna flyttar mellan knapparna i en grupp, som i en vanlig radiogrupp. */
export function piltangent(e: KeyboardEvent<HTMLElement>) {
  const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
  if (!d) return;
  e.preventDefault();
  const knappar = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
  const nasta = knappar[(knappar.indexOf(document.activeElement as HTMLButtonElement) + d + knappar.length) % knappar.length];
  nasta?.focus();
  /* I en grupp med ett enda val följer valet med fokus, som i webbläsarens egna. */
  if (nasta?.role === "radio") nasta.click();
  nasta?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

/** Har kunden bett om mindre rörelse? Då visas slutläget direkt. */
export const arLugn = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
