import { fotFranSko, storleksskal, type Fotpar } from "@kardua/passform";
import { fragarKlader, grad, matchskal, type Plagg, type Sits, type Sko, type Tillfalle, type Underlag, type Vader, type Valt } from "@kardua/shopify";
import { skopris, visaPris } from "./form";
import { basta, harMatt } from "./passa";
import { rada, skrivTal, t } from "./texter";

/* Samma regler som sajtens verktyg/Valj.tsx. Själva valet görs i @kardua/shopify. */

export type Falt = "for" | "till" | "storlek" | "max";
/** null betyder att kunden har svarat att hon inte vet, eller att det inte spelar någon roll. Saknas svaret är frågan inte ställd än. */
export interface Svar { for?: Tillfalle; till?: Plagg | null; storlek?: number | null; max?: number | null }

/** Frågorna i ordning. Kläderna hoppas över på löprundan, i skogen och hemma, och storleken när fötterna är mätta. */
export const fragorna = (svar: Svar, mattad: boolean): Falt[] =>
  (["for", "till", "storlek", "max"] as const).filter((f) => (f !== "till" || !svar.for || fragarKlader(svar.for)) && (f !== "storlek" || !mattad));
export const nastaFraga = (svar: Svar, mattad: boolean): Falt | null => fragorna(svar, mattad).find((f) => svar[f] === undefined) ?? null;

/** Foten hos den som brukar ha en viss storlek. */
export const brukar = (eu: number): Fotpar => { const fot = fotFranSko(eu, "sneaker", "sitter"); return { vanster: fot, hoger: fot, metod: "sko" }; };
export const sitsen = (sko: Sko, par: Fotpar | null): Sits => {
  if (!par || !harMatt(sko)) return "okand";
  const p = basta(sko, par)?.passning;
  return p === "sitter" ? "sitter" : p === "tajt" || p === "rymlig" ? "nara" : "sitter_inte";
};

const fina = new Set<Sko["kategori"]>(["finskor", "loafers", "pumps", "ballerinor"]);

/** Varför just det här paret, en rad i taget. Bara sådant som står i skons uppgifter eller i våra tumregler. */
export function skalen(v: Valt, svar: Svar, par: Fotpar | null): string[] {
  const { sko } = v;
  const { for: f } = svar;
  if (!f) return [];
  const lista = (n: "vader" | "underlag", bara?: readonly (Vader | Underlag)[]) =>
    rada((sko[n] as readonly (Vader | Underlag)[]).filter((x) => !bara || bara.includes(x)).map((x) => t(`${n}.${x}` as "vader.regn").toLowerCase()));
  const vader = lista("vader", f === "sommar" ? ["varme"] : ["regn", "slask", "minusgrader"]);
  const underlag = lista("underlag", f === "hemma" ? ["inne"] : undefined);
  const gjord = f === "kontor" || f === "fest" ? t(`valj.skal.${f}_${fina.has(sko.kategori) ? "fin" : "ledig"}`)
    : f === "regn" ? t("valj.skal.klarar", { lista: vader })
    : f === "sommar" ? t("valj.skal.gjord", { lista: vader })
    : f === "skog" && vader && underlag ? t("valj.skal.klarargjord", { vader, underlag })
    : underlag ? t("valj.skal.gjord", { lista: underlag }) : null;
  const plagg = fragarKlader(f) ? svar.till : null;
  const farg = !plagg || !sko.farg ? null
    : v.krock ? t("valj.skal.fargen", { plagg: t(`matcha.plagg.${plagg}`).toLowerCase(), dom: t(`matcha.dom.g${grad(plagg, sko.farg)}`).toLowerCase() })
    : `${t(`matcha.skal.${matchskal(plagg, sko.farg)}.rubrik`)}. ${t(`matcha.skal.${matchskal(plagg, sko.farg)}.text`)}`;
  const b = par ? basta(sko, par) : null;
  const eu = svar.storlek ? skrivTal(svar.storlek) : null;
  const passar = !par ? t("valj.skal.vetInte") : !harMatt(sko) ? t("valj.skal.saknas")
    : !eu ? `${b ? t(`passning.${b.passning}`, { storlek: skrivTal(b.storlek.eu) }) : t("passning.ingenSitter")}.`
    : !b || v.sits === "sitter_inte" ? t("valj.skal.ingenBrukar", { eu })
    : v.sits === "nara" ? t("valj.skal.brukarNara", { storlek: skrivTal(b.storlek.eu), eu, dom: t(b.passning === "tajt" ? "valj.skal.tajt" : "valj.skal.rymlig") })
    : t("valj.skal.brukar", { storlek: skrivTal(b.storlek.eu), eu });
  const annan = svar.storlek && b && v.sits !== "sitter_inte" ? storleksskal(svar.storlek, b.storlek, sko.typ) : null;
  const pris = `${skopris(sko).nu.replace(/^./, (x) => x.toUpperCase())}.${v.over > 0 ? ` ${t("valj.skal.over", { pris: visaPris({ belopp: v.over, valuta: sko.pris.valuta }) })}` : ""}`;
  return [gjord, farg, annan ? `${passar} ${t(`valj.skal.varfor.${annan}`)}` : passar, pris].filter((x) => x !== null);
}
