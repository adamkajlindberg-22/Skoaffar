import { skoar } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import type { Hyllsko } from "./kund";
import { visaPris } from "./form";
import { sprak, t, versal } from "./texter";

/** Fotot till ett blad: en miljö ur appen, eller skon själv. */
export type Bladfoto = { scen: "hylla" | "kullersten" } | { sko: Hyllsko; andra?: boolean };
export interface Blad { nyckel: string; foto: Bladfoto; stort: string; text: string }

const dagnamn = (d: number) => versal(new Date(2026, 0, 4 + d, 12).toLocaleDateString(sprak === "sv" ? "sv-SE" : "en-SE", { weekday: "long" }));

/** Året som några få blad med varsin siffra. Det sista är det man sparar och skickar. null när inget är uppskrivet än. */
export function skoaret(hylla: readonly Hyllsko[], idag: string): { ganger: number; mest: Hyllsko; blad: Blad[] } | null {
  const { dagar, ganger, mest, varde, veckodag, glomd } = skoar(hylla, idag);
  if (!mest) return null;
  const kr = (n: number) => visaPris({ belopp: n, valuta: "SEK" });
  const blad: Blad[] = [
    { nyckel: "dagar", foto: { scen: "hylla" }, ...(dagar > 0 ? { stort: t("hyllan.aret.dagar", { antal: dagar }), text: t("hyllan.aret.dagarText") } : { stort: t("hyllan.aret.ganger", { antal: ganger }), text: t("hyllan.aret.gangerText") }) },
    ...(varde ? [{ nyckel: "varde", foto: { sko: varde.sko, andra: varde.sko === mest.sko }, stort: kr(varde.perGang), text: t("hyllan.aret.varde", { namn: varde.sko.namn }) }] : []),
    ...(veckodag ? [{ nyckel: "veckodag", foto: { scen: "kullersten" as const }, stort: dagnamn(veckodag.dag), text: t("hyllan.aret.veckodag", { namn: veckodag.sko.namn }) }] : []),
    ...(glomd ? [{ nyckel: "glomd", foto: { sko: glomd.sko }, stort: t("hyllan.aret.dagar", { antal: glomd.dagar }), text: t("hyllan.aret.glomd", { namn: glomd.sko.namn }) }] : []),
    { nyckel: "mest", foto: { sko: mest.sko }, stort: t("hyllan.aret.ganger", { antal: mest.ganger }), text: !varde ? t("hyllan.aret.mest", { namn: mest.sko.namn }) : varde.sko === mest.sko ? t("hyllan.aret.bildBada", { namn: mest.sko.namn, pris: kr(varde.perGang) }) : `${t("hyllan.aret.mest", { namn: mest.sko.namn })} ${t("hyllan.aret.bildPris", { namn: varde.sko.namn, pris: kr(varde.perGang) })}` },
  ];
  return { ganger, mest: mest.sko, blad };
}

/** Skons foto till ett blad: i sin miljö om den är köpt här. En andra bild när samma sko är med två gånger. */
export const skofoto = (vara: Sko, andra = false): string => (andra ? (vara.bilder.nara[0]?.src ?? vara.bilder.kort) : vara.bilder.kort);
