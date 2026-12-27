"use client";

import { useTranslations } from "next-intl";
import { gilla, useGillade } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";

/** Sparar skon bland de gillade. Samma lista som Svep fyller på. */
export function Gilla({ handle, namn }: { handle: string; namn: string }) {
  const t = useTranslations("produkt");
  const gillad = useGillade().includes(handle);
  const ja = useArKlient() && gillad;
  return <button type="button" className="textknapp" aria-pressed={ja} onClick={() => gilla(handle, !gillad)}>{t(ja ? "gillad" : "gilla")}<span className="dold"> {namn}</span></button>;
}
