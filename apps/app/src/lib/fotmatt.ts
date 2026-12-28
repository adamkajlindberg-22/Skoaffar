import { bastaStorlek, fotFranInnersula, fotFranSko, iAndraLander, inreMatt, langstaFoten, tolkaMatt, type Fot, type Fotpar, type Skotyp } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import type { Hyllsko } from "./kund";
import { skrivTal, t } from "./texter";

export const skotyper: readonly Skotyp[] = ["sneaker", "kanga", "loafer", "ballerina", "pump", "lopsko"];
export type Satt = "tajt" | "sitter" | "rymlig";

export interface Minsko {
  /** Skon om den är köpt här och har ett innermått. */
  sko: Sko | null;
  typ: Skotyp;
  eu: string;
  inner: string;
  satt: Satt;
}

/** Skorna på hyllan som är köpta här och har ett innermått. Då vet vi redan storleken och slipper fråga. */
export function mattsatta(hylla: readonly Hyllsko[], butiken: readonly Sko[]): { sko: Sko; eu: number | null }[] {
  const ut = new Map<string, { sko: Sko; eu: number | null }>();
  for (const { handle, eu } of hylla) {
    const sko = butiken.find((s) => s.handle === handle);
    if (sko?.storlekar.some((s) => s.matt)) ut.set(sko.handle, { sko, eu });
  }
  return [...ut.values()];
}

/** Fotens längd ur en sko som sitter. Innersulan går före storleken, för den går att mäta. */
export function fotUrSko({ sko, typ, eu, inner, satt }: Minsko): { fot: Fot; fel: null } | { fot: null; fel: "inner" | "storlek" } {
  if (!sko && inner.trim()) {
    const sula = tolkaMatt(inner);
    return sula.ok ? { fot: fotFranInnersula(sula.mm, typ, satt), fel: null } : { fot: null, fel: "inner" };
  }
  const tal = Number(eu.trim().replace(",", "."));
  if (!(tal >= 30 && tal <= 52)) return { fot: null, fel: "storlek" };
  return { fot: fotFranSko(tal, sko?.typ ?? typ, satt, sko?.storlekar.find((s) => s.eu === tal)?.matt?.inreLangd), fel: null };
}

const heltal = Array.from({ length: 16 }, (_, i) => inreMatt(34 + i));
export interface Storleksrad { typ: Skotyp; eu: number | null; uk: number | null; usHerr: number | null; usDam: number | null }

/** Ungefärlig storlek för varje sorts sko, även så som den skrivs i andra länder. */
export const storleksrader = (par: Fotpar): Storleksrad[] =>
  skotyper.map((typ) => {
    const eu = bastaStorlek(par, heltal, typ)?.storlek.eu ?? null;
    return { typ, eu, ...(eu === null ? { uk: null, usHerr: null, usDam: null } : iAndraLander(eu)) };
  });

/** Fötternas längd på en rad. Från en sko vet vi bara en längd, och då står det bara en. */
export const langdrad = ({ vanster, hoger, metod }: Fotpar): string =>
  metod === "sko" ? t("gemensamt.mm", { tal: skrivTal(vanster.langd) }) : t("fotpasset.vh", { v: skrivTal(vanster.langd), h: skrivTal(hoger.langd) });

/** Hur säkert måttet är, och vad det bygger på. Ett mått från en sko får aldrig se ut som ett från linjalen. */
export const sakerhet = (par: Fotpar): string => t(`fotpasset.sakert.${par.metod}`, { mm: langstaFoten(par).fot.fel });
