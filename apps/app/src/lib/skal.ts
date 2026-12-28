import type { Fraga, Skal, Sko } from "@kardua/shopify";
import { rada, skrivTal, sprak, t, tfri, versal } from "./texter";

/** Bygger en mening av skälen från sökningen. Säger bara sådant som står i skons uppgifter. */
export function varfor(sko: Sko, skal: readonly Skal[]): string {
  const plats = skal.filter((s) => s.typ === "underlag").map((s) => tfri(`underlag.${s.varde}`).toLowerCase());
  const vader = skal.filter((s) => s.typ === "vader").map((s) => tfri(`vader.${s.varde}`).toLowerCase());
  const farg = skal.find((s) => s.typ === "farg");
  const last = skal.find((s) => s.typ === "last");
  const klack = skal.find((s) => s.typ === "klack");
  const fint = skal.some((s) => s.typ === "fint");
  const plagg = skal.find((s) => s.typ === "plagg");
  const delar = [
    plagg && t("fraga.skal.plagg", { plagg: t(`matcha.plagg.${plagg.varde}`).toLowerCase() }),
    farg && tfri(`farg.${farg.varde}`).toLowerCase(),
    last && tfri(`passning.last_${last.varde}`).toLowerCase(),
    (plats.length || vader.length) && t("app.fraga.gjordFor", { vad: rada([...plats, ...vader]) }),
    klack && t("app.fraga.klack", { mm: skrivTal(Number(klack.varde)) }),
    fint && t("fraga.skal.fint"),
    skal.some((s) => s.typ === "snorlos") && t("fraga.skal.snorlos"),
    skal.some((s) => s.typ === "utanLader") && t("fraga.skal.utanLader"),
  ].filter((d): d is string => !!d);
  return delar.length ? `${versal(rada(delar))}.` : `${sko.rubrik[sprak]}.`;
}

/** Det kunden bad om men som skon inte är gjord för. Sägs rakt ut, annars ser ett förslag bättre ut än det är. */
export function saknar(sko: Sko, fraga: Pick<Fraga, "vader" | "underlag">): string | null {
  const vad = [
    ...fraga.underlag.filter((u) => !sko.underlag.includes(u)).map((u) => tfri(`underlag.${u}`).toLowerCase()),
    ...fraga.vader.filter((v) => !sko.vader.includes(v)).map((v) => tfri(`vader.${v}`).toLowerCase()),
  ];
  return vad.length ? t("app.fraga.inteFor", { vad: rada(vad) }) : null;
}

/** Ont, sår och diabetes är inget en skobutik ska svara på. */
export const arVardfraga = (text: string): boolean =>
  /(^|[^a-zåäö])(ont|värk\w*|smärt\w*|sår|diabet\w*|skavsår|hälsporre|hallux\w*|pain\w*|hurts?|ache\w*|wound\w*|ulcer\w*|bunion\w*|plantar\w*)(?![a-zåäö])/i.test(text);
