import type { Kalla, Last, Skotyp } from "@kardua/passform";
import type { Fargnyckel, Flertext, Friform, Kategori, Materialnyckel, Underlag, Vader } from "./typer";

/**
 * Vad fälten i Shopify får innehålla, och orden leverantörer brukar skriva i stället.
 * Bara ord som betyder exakt samma sak står här. Kan ordet betyda två saker blir uppgiften tom och hamnar i kontrollen (npm run koll).
 */
type Ordlista<T extends string> = Record<T, string>;

const typord: Ordlista<Skotyp> = {
  sneaker: "sneakers, gympasko, gympaskor, trainers", kanga: "känga, kängor, kangor", ballerina: "ballerinor, ballerinasko, ballet flat, ballet flats", loafer: "loafers",
  pump: "pumps", lopsko: "löparsko, löparskor, lopskor, running shoe, running shoes", stovel: "stövel, stövlar, stovlar", finsko: "finskor, oxford, derby", sandal: "sandaler, sandals", toffla: "tofflor, slipper, slippers",
};
const lastord: Ordlista<Last> = { smal: "narrow, smal läst", normal: "medium, regular, standard, normal läst", bred: "wide, bred läst" };
const fargord: Ordlista<Fargnyckel> = {
  konjak: "cognac, tan", vit: "vitt, white, off white, off-white, kritvit, benvit", svart: "black", marin: "marinblå, navy, navy blue, dark navy", brun: "brunt, brown, dark brown, mörkbrun",
  vinrod: "vinröd, burgundy, bordeaux", gra: "grå, grey, gray, ljusgrå, mörkgrå, light grey, dark grey", gron: "grön, green, olive, olivgrön, olive green, mörkgrön, dark green", beige: "sand, sandfärgad",
};
const materialord: Ordlista<Materialnyckel> = {
  lader: "läder, leather, full grain leather, skinn, calf leather, kalvskinn", mocka: "suede, mockaskinn, nubuck, nubuk", textil: "textile, canvas, mesh, tyg, filt, ull, wool, felt", gummi: "rubber, naturgummi, natural rubber",
  vaxad_bomull: "vaxad bomull, waxed cotton", annat: "other, synthetic, syntet, konstläder, faux leather",
};
const underlagsord: Ordlista<Underlag> = { gata: "asfalt, stad, street, city", kullersten: "cobblestone, cobblestones", gras: "gräs, grass", sno: "snö, snow", inne: "inomhus, indoor, indoors" };
const vaderord: Ordlista<Vader> = { torrt: "torr, dry", regn: "rain, vattentät, waterproof", slask: "slush", minusgrader: "kyla, cold, vinter, winter", varme: "värme, heat, sommar, summer" };
const kallord: Ordlista<Kalla> = { leverantor: "leverantör, supplier", uppmatt: "uppmätt, measured", tabell: "table", raknad: "" };

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s_-]+/g, " ").trim();
function tolk<T extends string>(ord: Ordlista<T>): (v: unknown) => T | null {
  const uppslag = new Map<string, T>();
  for (const [nyckel, andra] of Object.entries(ord) as [T, string][]) for (const o of [nyckel, ...andra.split(",")]) if (o.trim()) uppslag.set(norm(o), nyckel);
  return (v) => (typeof v === "string" ? (uppslag.get(norm(v)) ?? null) : null);
}
export const lasTyp = tolk(typord), lasLast = tolk(lastord), lasFarg = tolk(fargord), lasMaterial = tolk(materialord), lasUnderlag = tolk(underlagsord), lasVader = tolk(vaderord), lasKalla = tolk(kallord);

const nycklar = <T extends string>(o: Ordlista<T>) => Object.keys(o) as T[];
export const SKOTYPER = nycklar(typord), LASTER = nycklar(lastord), FARGER = nycklar(fargord), MATERIAL = nycklar(materialord), UNDERLAG = nycklar(underlagsord), VADER = nycklar(vaderord);

export const kategoriAv: Record<Skotyp, Kategori> = { sneaker: "sneakers", kanga: "kangor", ballerina: "ballerinor", loafer: "loafers", pump: "pumps", lopsko: "lopskor", stovel: "stovlar", finsko: "finskor", sandal: "sandaler", toffla: "tofflor" };
/** Vad skon kallas när leverantören inte har skrivit någon produkttyp. */
export const sortnamn: Record<Skotyp, Flertext> = {
  sneaker: { sv: "Sneaker", en: "Sneaker" }, kanga: { sv: "Känga", en: "Boot" }, ballerina: { sv: "Ballerina", en: "Ballet flat" }, loafer: { sv: "Loafer", en: "Loafer" }, pump: { sv: "Pumps", en: "Pump" },
  lopsko: { sv: "Löparsko", en: "Running shoe" }, stovel: { sv: "Stövel", en: "Tall boot" }, finsko: { sv: "Finsko", en: "Dress shoe" }, sandal: { sv: "Sandal", en: "Sandal" }, toffla: { sv: "Toffla", en: "Slipper" },
};
/** Hur en friställd bild av sorten är beskuren, så att den står rätt på hyllan. */
export const friformAv: Record<Skotyp, Friform> = { sneaker: "lag", kanga: "hog", ballerina: "ballerina", loafer: "lag", pump: "hel", lopsko: "hel", stovel: "skaft", finsko: "lag", sandal: "lag", toffla: "lag" };

const brak: Record<string, number> = { "½": 0.5, "1/2": 0.5, "⅓": 0.3, "1/3": 0.3, "⅔": 0.7, "2/3": 0.7 };
/**
 * EU-storleken ur leverantörens text: 42, 42,5, "EU 42", "42 (UK 8)", "42 1/2" och "42 2/3".
 * null när det bara står en brittisk eller amerikansk storlek, eller två storlekar på en gång. Då räknar vi inte om.
 */
export function lasStorlek(text: string): number | null {
  const t = text.trim().replace(/\(.*?\)/g, " ").replace(/,/g, ".");
  if (/\b(uk|us|cm|mm)\b/i.test(t) && !/\beu\b/i.test(t)) return null;
  const m = t.match(/(?:^|[^\d.])(\d{2}(?:\.\d+)?)\s*(½|⅓|⅔|[12]\/[23])?(?![\d/])/i);
  if (!m || /\d{2}\s*[-/–]\s*\d{2}/.test(t)) return null;
  const eu = Number(m[1]) + (m[2] ? (brak[m[2]] ?? 0) : 0);
  return eu >= 15 && eu <= 55 ? Math.round(eu * 10) / 10 : null;
}

const entiteter: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", ndash: "–", mdash: "–", hellip: "…", bull: "•", middot: "·", aring: "å", auml: "ä", ouml: "ö", Aring: "Å", Auml: "Ä", Ouml: "Ö", eacute: "é" };
/** Beskrivningen som ren text med ett stycke per rad. Punkter i listor börjar med ett tankstreck. All HTML försvinner. */
export function lasBeskrivning(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/\s+/g, " ")
    .replace(/<li[^>]*>/gi, "\n– ").replace(/<br\s*\/?>|<\/?(p|div|ul|ol|h[1-6]|tr|table)\b[^>]*>/gi, "\n").replace(/<[^>]*>/g, "")
    .replace(/&(#x?[\da-f]+|\w+);/gi, (hel, k: string) => (k[0] === "#" ? String.fromCodePoint(Math.min(0x10ffff, k[1]?.toLowerCase() === "x" ? parseInt(k.slice(2), 16) : Number(k.slice(1))) || 32) : (entiteter[k] ?? hel)))
    .split("\n").map((r) => r.replace(/\s+/g, " ").trim()).filter((r) => r && r !== "–").join("\n");
}
