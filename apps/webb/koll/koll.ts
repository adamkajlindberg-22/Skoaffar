import { existsSync } from "node:fs";
import { hamtaRaa, lasProdukt, type Butik } from "@kardua/shopify";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import svTexter from "@kardua/texter/sv.json";
import enTexter from "@kardua/texter/en.json";
import { sv } from "@/innehall/sv";
import { en } from "@/innehall/en";
import { granskaMiljo, granskaSkor, granskaTexter, oversattAdress, rapport, utanEngelska, type Punkt } from "./granska";

const TABELLER = ["profil", "fot", "hylla", "svep", "kvot", "angra", "bevakning"];
const orsak = (f: unknown) => (f instanceof Error ? f.message : String(f)).slice(0, 160);

async function skorna(): Promise<Punkt[]> {
  const { SHOPIFY_DOMAN: doman, SHOPIFY_STOREFRONT_PRIVAT: nyckel } = process.env;
  if (!doman || !nyckel) return [];
  const butik: Butik = { doman, nyckel, land: "SE", sprak: "sv" };
  try {
    const [pa, engelska] = await Promise.all([hamtaRaa(butik), hamtaRaa({ ...butik, sprak: "en" })]);
    const sv = pa.map((p) => lasProdukt(p, "sv")), en = engelska.map((p) => lasProdukt(p, "en"));
    const skor = sv.flatMap((x) => x.skor);
    const paEngelska = en.flatMap((x) => x.skor);
    return [{ slag: "bra", vad: "Shopify svarar" }, ...granskaSkor(skor, [...sv.flatMap((x) => x.brister), ...utanEngelska(skor, paEngelska)]), ...oversattAdress(skor, paEngelska)];
  } catch (f) { return [{ slag: "stopp", vad: "Shopify svarar inte som det ska.", gor: orsak(f) }]; }
}

/** Ångrade köp där mejlet till företaget aldrig gick i väg. Ingen annan säger till om dem, och kunden ska ha pengarna inom fjorton dagar. */
export async function ohorda(db: Pick<SupabaseClient, "from">): Promise<Punkt[]> {
  const { data, error } = await db.from("angra").select("ordernummer").eq("meddelat", false).limit(50);
  if (error) return [{ slag: "stopp", vad: "Det går inte att se om något ångrat köp ligger obesvarat.", gor: orsak(error.message) }];
  const nr = (data ?? []).map((x) => String((x as { ordernummer: string }).ordernummer));
  return nr.length ? [{ slag: "stopp", vad: `${nr.length} ångrade köp kom aldrig fram till er mejl: ${nr.slice(0, 5).join(", ")}${nr.length > 5 ? " med flera" : ""}.`, gor: "Öppna tabellen angra i Supabase och svara kunderna. Sätt meddelat till true när det är gjort." }] : [];
}

async function databasen(): Promise<Punkt[]> {
  const { SUPABASE_URL: adress, SUPABASE_HEMLIG_NYCKEL: nyckel } = process.env;
  if (!adress || !nyckel) return [];
  const db = createClient(adress, nyckel, { auth: { persistSession: false, autoRefreshToken: false } });
  const svar = await Promise.all(TABELLER.map(async (t) => { const { error } = await db.from(t).select("*").limit(1); return error ? `${t} (${error.message.slice(0, 80)})` : null; }));
  const fel = svar.filter((x) => x !== null);
  return [fel.length ? { slag: "stopp", vad: `Databasen saknar eller nekar: ${fel.join(", ")}.`, gor: "Kör filen i supabase/migrations och kontrollera att nyckeln är den hemliga." } : { slag: "bra", vad: "Databasen har alla tabeller" }, ...(await ohorda(db))];
}

async function sajten(): Promise<Punkt[]> {
  const adress = process.env.KARDUA_ADRESS;
  if (!adress) return [];
  try {
    const r = await fetch(`${adress}/api/lage`, { signal: AbortSignal.timeout(10_000) });
    return [r.ok ? { slag: "bra", vad: "Sajten svarar på sin adress" } : { slag: "bor", vad: `Sajten svarar ${r.status} på ${adress}.`, gor: "Är den här versionen upplagd?" }];
  } catch { return [{ slag: "bor", vad: `Sajten går inte att nå på ${adress}.`, gor: "Det är rätt om den inte är upplagd än." }]; }
}

export async function koll(webb: string): Promise<{ text: string; stopp: number }> {
  const finns = (f: string) => existsSync(`${webb}/public/juridik/${f}`);
  const tavla: Punkt[] = finns("reklamation-sv.svg") && finns("reklamation-en.svg")
    ? [{ slag: "bra", vad: "EU:s meddelande om reklamationsrätten" }]
    : [{ slag: "stopp", vad: "EU:s meddelande om reklamationsrätten saknas.", gor: "Hämta kommissionens filer och lägg dem i apps/webb/public/juridik, se docs/fore-lansering.md." }];
  const [skor, db, sajt] = await Promise.all([skorna(), databasen(), sajten()]);
  const punkter = [...granskaMiljo(process.env), ...skor, ...db, ...sajt, ...tavla, ...granskaTexter({ "apps/webb/src/innehall/sv.ts": sv, "apps/webb/src/innehall/en.ts": en, "paket/texter/sv.json": svTexter, "paket/texter/en.json": enTexter })];
  return { text: rapport(punkter), stopp: punkter.filter((p) => p.slag === "stopp").length };
}
