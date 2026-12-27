import type { Skal, Sko } from "@kardua/shopify";
import { rada, skrivTal, sprak, t, tfri, versal } from "./texter";

/** Bygger en mening av skälen från sökningen. Säger bara sådant som står i skons uppgifter. */
export function varfor(sko: Sko, skal: readonly Skal[]): string {
  const plats = skal.filter((s) => s.typ === "underlag").map((s) => tfri(`underlag.${s.varde}`).toLowerCase());
  const vader = skal.filter((s) => s.typ === "vader").map((s) => tfri(`vader.${s.varde}`).toLowerCase());
  const farg = skal.find((s) => s.typ === "farg");
  const last = skal.find((s) => s.typ === "last");
  const klack = skal.find((s) => s.typ === "klack");
  const delar = [
    farg && tfri(`farg.${farg.varde}`).toLowerCase(),
    last && tfri(`passning.last_${last.varde}`).toLowerCase(),
    (plats.length || vader.length) && t("app.fraga.gjordFor", { vad: rada([...plats, ...vader]) }),
    klack && t("app.fraga.klack", { mm: skrivTal(Number(klack.varde)) }),
  ].filter((d): d is string => !!d);
  return delar.length ? `${versal(rada(delar))}.` : `${sko.rubrik[sprak]}.`;
}

/** Ont, sår och diabetes är inget en skobutik ska svara på. */
export const arVardfraga = (text: string): boolean =>
  /(^|[^a-zåäö])(ont|värk\w*|smärt\w*|sår|diabet\w*|skavsår|hälsporre|hallux\w*|pain\w*|hurts?|ache\w*|wound\w*|ulcer\w*|bunion\w*|plantar\w*)(?![a-zåäö])/i.test(text);
