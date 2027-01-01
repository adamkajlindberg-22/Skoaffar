import type { Faltbrist, Helsko } from "@kardua/shopify";

/** stopp: butiken får inte öppna så. bor: det går att öppna, men något saknas för kunden. bra: klart. */
export interface Punkt { slag: "stopp" | "bor" | "bra"; vad: string; gor?: string }
type Miljo = Record<string, string | undefined>;

const stopp = (vad: string, gor?: string): Punkt => ({ slag: "stopp", vad, gor });
const bor = (vad: string, gor?: string): Punkt => ({ slag: "bor", vad, gor });
const bra = (vad: string): Punkt => ({ slag: "bra", vad });

/** Inställningarna på servern. Skriver aldrig ut ett värde, bara namnet på det som saknas. */
export function granskaMiljo(m: Miljo): Punkt[] {
  const har = (...n: string[]) => n.filter((x) => !m[x]?.trim());
  const ut: Punkt[] = [];
  const krav = (rubrik: string, namn: string[], utan: string, slag: typeof stopp = stopp) => { const s = har(...namn); ut.push(s.length ? slag(`${rubrik}: ${s.join(", ")} saknas. ${utan}`, "Se docs/nycklar.md.") : bra(rubrik)); };

  const adress = m.KARDUA_ADRESS ?? "";
  ut.push(/^https:\/\/[^/\s]+$/.test(adress) ? bra("Sajtens adress") : stopp("KARDUA_ADRESS ska börja på https:// och sluta utan snedstreck.", "Utan den blir länkarna i mejl och sökmotorer fel."));
  ut.push((m.KARDUA_HEMLIGHET ?? "").length >= 32 ? bra("Hemligheten som krypterar inloggningen") : stopp("KARDUA_HEMLIGHET saknas eller är kortare än 32 tecken.", "Kör openssl rand -base64 48 och lägg in svaret."));
  krav("Företagets uppgifter", ["KARDUA_BOLAG", "KARDUA_ORGNR", "KARDUA_POSTADRESS", "KARDUA_KUNDMEJL", "KARDUA_TELEFON"], "Lagen kräver att de står på sajten.");
  krav("Shopify", ["SHOPIFY_DOMAN", "SHOPIFY_STOREFRONT_PRIVAT"], "Då finns inga skor att köpa.");
  if (m.SHOPIFY_DOMAN && !/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(m.SHOPIFY_DOMAN)) ut.push(stopp("SHOPIFY_DOMAN ska se ut som namnet.myshopify.com."));
  krav("Kundkontot", ["SHOPIFY_KUNDKLIENT"], "Då kan ingen logga in eller se sina köp.");
  krav("Databasen", ["SUPABASE_URL", "SUPABASE_HEMLIG_NYCKEL"], "Då sparas varken konton, hyllor eller ångrade köp.");
  krav("Mejlen", ["RESEND_API_KEY", "KARDUA_AVSANDARE"], "Kunden måste få ett kvitto när ett köp ångras.");
  if (m.KARDUA_AVSANDARE && !/^[^<>]+ <[^<>@\s]+@[^<>@\s]+\.[^<>@\s]+>$/.test(m.KARDUA_AVSANDARE)) ut.push(stopp("KARDUA_AVSANDARE ska skrivas Kardua <hej@kardua.se>."));
  ut.push(m.KARDUA_PROVKOP?.trim() ? stopp("KARDUA_PROVKOP är påslaget.", "Ta bort det, annars går exempelskor att lägga i kassan innan sajten är öppen.") : bra("Provköpet är avstängt"));
  krav("Besked när en storlek finns igen", ["SHOPIFY_WEBHOOKHEMLIGHET"], "Då visas inte Säg till, och ändringar i Shopify syns först efter tio minuter.", bor);
  krav("Fråga med AI", ["ANTHROPIC_API_KEY"], "Då svarar Karduas egen sökning.", bor);
  ut.push(!m.FASHN_API_KEY || !m.ANTHROPIC_API_KEY
    ? bor(`Studions provning på egna ben är stängd. ${har("FASHN_API_KEY", "ANTHROPIC_API_KEY").join(" och ")} saknas.`, "Fotona måste granskas innan de skickas vidare. Att ställa skon i sitt foto fungerar ändå.")
    : m.FAL_KEY ? bra("Studions provning") : bor("Studion har ingen reserv och inga andra platser. FAL_KEY saknas."));
  krav("Vädret i Dagens skor", ["KARDUA_VADERKONTAKT"], "Då väljer kunden vädret själv.", bor);
  for (const n of ["KARDUA_FRAGETAK", "KARDUA_STUDIOTAK"]) if (m[n] && !/^\d+$/.test(m[n]!)) ut.push(stopp(`${n} ska vara ett heltal.`));
  ut.push(m.KARDUA_OPPEN === "1" ? bra("Sökmotorerna får visa sajten") : bor("KARDUA_OPPEN är inte 1.", "Sätt den sist, när allt annat är klart."));
  return ut;
}

/** Meningar som lovar att något skrivs innan butiken öppnar. De får inte vara kvar när den gör det. */
const LOFTE = /innan (?:butiken|verktygen) öppnar|before the (?:shop|tools) opens?/i;
/** De här syns bara när en inställning saknas, och den kontrolleras för sig. */
const BARA_UTAN = new Set(["textsidor.fyllsI", "textsidor.utkast", "textsidor.service.stangt"]);

export function granskaTexter(kallor: Record<string, unknown>): Punkt[] {
  const kvar: { var: string; text: string }[] = [];
  const ga = (v: unknown, var_: string[], fil: string) => {
    if (typeof v === "string") { if (LOFTE.test(v) && !BARA_UTAN.has(var_.join("."))) kvar.push({ var: `${fil}: ${var_.join(".")}`, text: v.split(". ").find((s) => LOFTE.test(s)) ?? v }); }
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) ga(x, [...var_, k], fil);
  };
  for (const [fil, v] of Object.entries(kallor)) ga(v, [], fil);
  return kvar.length ? kvar.map((k) => stopp(`Ofärdig text i ${k.var}`, `”${k.text.replace(/\.$/, "")}.” Skriv det som gäller.`)) : [bra("Inga löften om text som ska skrivas senare")];
}

const NAMN: Partial<Record<Faltbrist["falt"], string>> = {
  tillverkare: "tillverkarens kontaktuppgifter", ansvarig_eu: "ansvarig i EU", material_ovandel: "ovandelens material", material_foder: "fodrets material", material_yttersula: "yttersulans material",
  innermatt: "innermått", storlek: "storlek som går att läsa", pris: "pris", bild: "bild", skotyp: "skotyp", ean: "streckkod", leveransdagar: "leveransdagar", lagsta_pris_30: "lägsta pris de senaste 30 dagarna",
  beskrivning: "beskrivning", engelska: "engelsk text", underlag: "underlag", vader: "väder", farg: "färg", last: "läst", klackhojd: "klackhöjd",
};
/** Uppgifter som lagen kräver att kunden ser före köpet. */
const LAG = new Set<Faltbrist["falt"]>(["tillverkare", "ansvarig_eu", "material_ovandel", "material_foder", "material_yttersula"]);
const FOR_KUNDEN = new Set<Faltbrist["falt"]>(["innermatt", "leveransdagar", "beskrivning", "engelska", "lagsta_pris_30", "farg", "underlag", "vader"]);

/** Skorna i Shopify. Varje brist räknas en gång, med de första skorna som exempel. */
export function granskaSkor(skor: readonly Helsko[], brister: readonly Faltbrist[]): Punkt[] {
  const ut: Punkt[] = [];
  const riktiga = skor.filter((s) => !s.exempel), exempel = skor.length - riktiga.length;
  ut.push(riktiga.length ? bra(`${riktiga.length} skor går att visa`) : stopp("Det finns inga riktiga skor i Shopify.", "Se docs/skor-i-shopify.md."));
  if (exempel) ut.push(stopp(`${exempel} exempelskor är publicerade i Shopify.`, "Gör dem till utkast eller ta bort dem."));
  if (riktiga.length && !riktiga.some((s) => s.storlekar.some((x) => x.iLager))) ut.push(stopp("Alla skor är slut i lager."));
  const grupper = new Map<string, Faltbrist[]>();
  for (const b of brister) { const n = `${b.slag}:${b.falt}`; grupper.set(n, [...(grupper.get(n) ?? []), b]); }
  for (const lista of grupper.values()) {
    const { falt, slag } = lista[0]!;
    /* Läst, klackhöjd och streckkod är bra att ha. Kunden ser att de saknas, men det är inget att stanna för. */
    if (slag === "saknas" && !LAG.has(falt) && !FOR_KUNDEN.has(falt)) continue;
    const antal = new Set(lista.map((b) => b.handle)).size, sa = NAMN[falt] ?? falt;
    const vilka = [...new Set(lista.map((b) => b.handle))].slice(0, 3).join(", ") + (antal > 3 ? ` och ${antal - 3} till` : "");
    const vad = slag === "stopp" ? `${antal} skor visas inte. De saknar ${sa}.` : slag === "fel" ? `${antal} skor har ett värde i ${sa} som inte går att läsa.` : `${antal} skor saknar ${sa}.`;
    ut.push((slag === "stopp" || LAG.has(falt) ? stopp : bor)(vad, slag === "fel" && lista[0]!.varde ? `${vilka}. Värdet är till exempel ”${lista[0]!.varde}”.` : vilka));
  }
  return ut;
}

/** Den engelska beskrivningen är samma som den svenska. Då är den inte översatt. */
export const utanEngelska = (sv: readonly Helsko[], en: readonly Helsko[]): Faltbrist[] => {
  const pa = new Map(en.map((s) => [s.handle, s.beskrivning.en]));
  return sv.filter((s) => !s.exempel && s.beskrivning.sv && pa.get(s.handle) === s.beskrivning.sv).map((s) => ({ handle: s.handle, namn: s.namn, falt: "engelska", slag: "saknas" }));
};

/** En sko i flera färger får sin adress av färgens namn. Är namnet översatt hittar den engelska sajten inte skon. */
export function oversattAdress(sv: readonly Helsko[], en: readonly Helsko[]): Punkt[] {
  const finns = new Set(en.map((s) => s.handle)), borta = sv.filter((s) => !s.exempel && !finns.has(s.handle));
  return borta.length && en.length ? [{ slag: "stopp", vad: `${borta.length} skor har en annan adress på engelska: ${borta.slice(0, 3).map((s) => s.handle).join(", ")}.`, gor: "Ta bort översättningen av adressen och av alternativet Färg i Shopify. Sajten översätter färgerna själv." }] : [];
}

const RUBRIK = { stopp: "Måste rättas innan butiken öppnar", bor: "Går att öppna utan, men kunden märker det", bra: "Klart" } as const;
/** Listan som skrivs ut. */
export function rapport(punkter: readonly Punkt[]): string {
  const del = (slag: Punkt["slag"]) => {
    const p = punkter.filter((x) => x.slag === slag);
    return p.length ? `${RUBRIK[slag]} (${p.length})\n${p.map((x) => `  ${slag === "stopp" ? "✗" : slag === "bor" ? "·" : "✓"} ${x.vad}${x.gor ? `\n      ${x.gor}` : ""}`).join("\n")}\n` : "";
  };
  const n = punkter.filter((x) => x.slag === "stopp").length;
  return [del("stopp"), del("bor"), del("bra"), n ? `Butiken är inte redo. ${n} ${n === 1 ? "sak" : "saker"} måste rättas.` : "Inget hindrar butiken från att öppna."].filter(Boolean).join("\n");
}
