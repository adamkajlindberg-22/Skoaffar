import { finnArende, samtala, type Arende, type Samtal, type Sko } from "@kardua/shopify";
import { visaPris } from "./form";
import { arVardfraga } from "./skal";
import { t, tfri } from "./texter";

const HOGST = 3;

export interface Svar extends Samtal { vard: boolean; /** En praktisk fråga, som frakt eller retur. Står ensam eller före skorna. */ arende: Arende | null }

/** Svaret på den sista frågan i samtalet. En fråga om vården eller frakten, eller en utan träff, glöms, så att nästa inte också blir tom. */
export function svara(skor: readonly Sko[], samtal: readonly string[]): Svar {
  let svar: Svar = { ...samtala(skor, []), vard: false, arende: null };
  for (const text of samtal) {
    const vard = arVardfraga(text);
    const praktiskt = vard ? null : finnArende(text);
    const arende = praktiskt?.arende ?? null;
    if (vard || praktiskt?.ensam) { svar = { ...samtala(skor, []), minns: svar.minns, vard, arende }; continue; }
    const s = samtala(skor, [...svar.minns, text]);
    svar = { ...s, traffar: s.traffar.slice(0, HOGST), vard, arende };
  }
  return svar;
}

/** Högst fyra följdfrågor med ett tryck. Bara sådana som ger minst en sko, och en annan än de som redan syns. */
export function snabbval(skor: readonly Sko[], { fraga, traffar, minns, brist: saknas }: Svar): string[] {
  const forst = traffar[0]?.sko;
  if (!forst || saknas?.typ === "pris") return [];
  const visade = new Set(traffar.map((x) => x.sko.handle));
  const farger = [...new Set(skor.filter((s) => s.kategori === forst.kategori).map((s) => s.farg))]
    .filter((f): f is NonNullable<Sko["farg"]> => !!f && !traffar.some((x) => x.sko.farg === f))
    .sort((a, b) => Number(b === "svart") - Number(a === "svart"));
  const billigast = traffar.map((x) => x.sko.pris).reduce((a, b) => (b.belopp < a.belopp ? b : a));
  /* Ett förslag som bara leder till "det har vi inte" är inget förslag. */
  const ny = (text: string) => { const s = samtala(skor, [...minns, text]); return s.brist ? [] : s.traffar.slice(0, HOGST); };
  const andrar = (text: string) => ny(text).some((x) => !visade.has(x.sko.handle)) || (ny(text).length > 0 && ny(text).length < visade.size);
  const regn = t("fraga.snabb.regn");
  return [
    ...farger.map((f) => t("fraga.snabb.farg", { farg: tfri(`sokning.brist.farger.${f}`) })).filter(andrar).slice(0, 2),
    ...[
      t("fraga.snabb.billigare", { pris: visaPris(billigast) }),
      ...(fraga.maxKlack === null && (forst.klackMm ?? 0) > 30 ? [t("fraga.snabb.platt")] : []),
      ...(fraga.vader.includes("regn") || !ny(regn)[0]?.sko.vader.includes("regn") ? [] : [regn]),
      ...(fraga.fint ? [] : [t("fraga.snabb.fint")]),
    ].filter(andrar),
  ].slice(0, 4);
}
