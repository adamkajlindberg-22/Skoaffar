import { sok, tolkaSamtal, type Fraga, type Sko, type Traff } from "@kardua/shopify";
import { visaPris } from "./form";
import { arVardfraga } from "./skal";
import { t, tfri } from "./texter";

const HOGST = 3;

export interface Svar { vard: boolean; fraga: Fraga; traffar: Traff[]; /** Det nästa fråga bygger vidare på. */ minns: string[] }

/** Svaret på den sista frågan i samtalet. En fråga om vården, eller en utan träff, glöms, så att nästa inte också blir tom. */
export function svara(skor: readonly Sko[], samtal: readonly string[]): Svar {
  let svar: Svar = { vard: false, fraga: tolkaSamtal([]), traffar: [], minns: [] };
  for (const text of samtal) {
    const { minns } = svar;
    const vard = arVardfraga(text);
    const fraga = tolkaSamtal(vard ? minns : [...minns, text]);
    const traffar = vard ? [] : sok(skor, fraga).slice(0, HOGST);
    svar = { vard, fraga, traffar, minns: traffar.length ? [...minns, text] : minns };
  }
  return svar;
}

/** Högst fyra följdfrågor med ett tryck. Bara sådana som ger minst en sko, och en annan än de som redan syns. */
export function snabbval(skor: readonly Sko[], { fraga, traffar, minns }: Svar): string[] {
  const forst = traffar[0]?.sko;
  if (!forst) return [];
  const visade = new Set(traffar.map((x) => x.sko.handle));
  const farger = [...new Set(skor.filter((s) => s.kategori === forst.kategori).map((s) => s.farg))]
    .filter((f): f is NonNullable<Sko["farg"]> => !!f && !traffar.some((x) => x.sko.farg === f))
    .sort((a, b) => Number(b === "svart") - Number(a === "svart"));
  const billigast = traffar.map((x) => x.sko.pris).reduce((a, b) => (b.belopp < a.belopp ? b : a));
  const ny = (text: string) => sok(skor, tolkaSamtal([...minns, text])).slice(0, HOGST);
  const andrar = (text: string) => ny(text).some((x) => !visade.has(x.sko.handle)) || (ny(text).length > 0 && ny(text).length < visade.size);
  const regn = t("fraga.snabb.regn");
  return [
    ...farger.map((f) => t("fraga.snabb.farg", { farg: tfri(`farg.${f}`).toLowerCase() })).filter(andrar).slice(0, 2),
    ...[
      t("fraga.snabb.billigare", { pris: visaPris(billigast) }),
      ...(fraga.maxKlack === null && (forst.klackMm ?? 0) > 30 ? [t("fraga.snabb.platt")] : []),
      ...(fraga.vader.includes("regn") || !ny(regn)[0]?.sko.vader.includes("regn") ? [] : [regn]),
      ...(fraga.fint ? [] : [t("fraga.snabb.fint")]),
    ].filter(andrar),
  ].slice(0, 4);
}
