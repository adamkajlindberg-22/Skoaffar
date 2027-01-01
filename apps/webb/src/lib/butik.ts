import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { bastaFoto, exempelskor, exempelvard, fraga, hamtaSkor, hamtaVard, latt, ryms, type Butik, type Helsko, type Sko, type Vardvara } from "@kardua/shopify";
import { arVit, bildslag } from "@/lib/server/bildslag";

/** Sajten är öppen för riktiga kunder. Då visas aldrig en exempelsko någonstans. */
export const oppen = () => process.env.KARDUA_OPPEN === "1";

/** Skorna sparas tio minuter. Shopify hör av sig när något ändras, se api/shopify, och då hämtas de om direkt. */
export const SKOMARKE = "skor";
/* Shopify skickar ofta sina fel med status 200: för många frågor, eller ett fel hos dem. Nexts egen cache sparar allt med 200, och då ligger felet kvar i tio minuter.
   Därför sparas svaret först när vi har sett att det innehåller skor. Går det fel används det förra svaret, och vi frågar igen nästa gång. */
class Trasigt extends Error { constructor(readonly status: number, readonly kropp: string) { super(`Shopify svarade ${status} med ett fel`); } }
/* Shopify säger till när en sko ändras, och då är det sparade borta. Svarar Shopify fel just då visas det vi senast såg, i stället för en trasig sida.
   Reserven ligger för sig och rörs inte av Shopifys meddelanden. Den skrivs över först när det finns ett nytt svar som duger. */
const reserv = (adress: string, fraga: string, kropp: string | null) => unstable_cache(async () => { if (kropp === null) throw new Error("Det finns ingen reserv"); return kropp; }, ["shopify-reserv", adress, fraga], { revalidate: 600 })();
const sparad: typeof fetch = async (adress, val) => {
  const till = String(adress), vad = String(val?.body);
  const hamta = unstable_cache(async () => {
    const svar = await fetch(till, { ...val, cache: "no-store" }), kropp = await svar.text();
    if (!svar.ok || (JSON.parse(kropp) as { errors?: unknown }).errors) throw new Trasigt(svar.status, kropp);
    return kropp;
  }, ["shopify", till, vad], { revalidate: 600, tags: [SKOMARKE] });
  try {
    const kropp = await hamta();
    await reserv(till, vad, kropp);
    return new Response(kropp);
  } catch (e) {
    const forra = await reserv(till, vad, null).catch(() => null);
    if (forra) { console.error("Shopify svarade inte som det skulle. Vi visar det vi senast såg.", e instanceof Trasigt ? e.status : e instanceof Error ? e.name : ""); return new Response(forra); }
    if (e instanceof Trasigt) return new Response(e.kropp, { status: e.status });
    throw e;
  }
};

/** Shopify när nycklarna finns, annars exempelbutiken. Exemplen är märkta och går inte att köpa. */
export function butik(sprak: "sv" | "en" = "sv", ip?: string): Butik | null {
  const { SHOPIFY_DOMAN: doman, SHOPIFY_STOREFRONT_PRIVAT: nyckel, KARDUA_PROVKOP } = process.env;
  if (!doman || !nyckel) return null;
  return { doman, nyckel, sprak, ip, land: "SE", provkop: KARDUA_PROVKOP === "1" && !oppen() };
}

/** Går det att hämta om skorna just nu? Annars behåller vi dem vi har, och ber Shopify höra av sig igen. */
export async function kanHamtaOm(): Promise<boolean> {
  const b = butik();
  if (!b) return true;
  try { await fraga({ ...b, fetch: (a, v) => fetch(a, { ...v, cache: "no-store" }) }, "{ shop { name } }", {}, 1); return true; } catch { return false; }
}

/** Produktbilder på vit botten märks ut, och ett parfoto på vit botten räknas inte som en miljö. */
async function medBilder(skor: Helsko[]): Promise<Helsko[]> {
  const slag = await bildslag(skor.flatMap((s) => [s.bilder.kort, s.bilder.par]));
  /* Bara när skon klipps behöver de andra fotona mätas. Har skon en röntgenbild hör den ihop med sitt foto och får inte bytas. */
  const klipps = new Set(skor.filter((s) => { const k = slag.get(s.bilder.kort); return s.bilder.dag === s.bilder.kort && k && !arVit(k) && ryms(k, 1) < 0.8; }));
  const fler = klipps.size ? await bildslag([...klipps].flatMap((s) => s.bilder.nara.slice(0, 6).map((f) => f.src))) : slag;
  return skor.map((forut) => {
    const val = klipps.has(forut) ? bastaFoto([slag.get(forut.bilder.kort), ...forut.bilder.nara.slice(0, 6).map((f) => fler.get(f.src))], ["stovlar", "kangor"].includes(forut.kategori)) : 0;
    const nytt = val ? forut.bilder.nara[val - 1]! : null;
    if (nytt) slag.set(nytt.src, fler.get(nytt.src)!);
    /* Det breda fotot ligger kvar bland skons övriga foton. */
    const s = !nytt ? forut : { ...forut, bilder: { ...forut.bilder, kort: nytt.src, dag: nytt.src, nara: [{ src: forut.bilder.kort, text: forut.alt }, ...forut.bilder.nara.filter((f) => f !== nytt)] } };
    const kort = slag.get(s.bilder.kort), par = slag.get(s.bilder.par);
    const motiv = { ...(kort && !arVit(kort) ? { kort } : {}), ...(par && !arVit(par) ? { par } : {}) };
    return { ...s, bilder: { ...s.bilder, ...(arVit(kort) ? { vitt: kort } : {}), ...(kort || par ? { motiv } : {}), par: arVit(par) ? s.bilder.kort : s.bilder.par } };
  });
}

/** Alla skor med allt om dem, de som finns att köpa först. En slutsåld sko ligger sist, så att länkar till den fortsätter att fungera. */
export const allaHela = cache(async (sprak: "sv" | "en"): Promise<Helsko[]> => {
  const b = butik(sprak);
  if (!b) return oppen() ? [] : exempelskor;
  /* Exempelskor i Shopify är till för att prova. När sajten öppnar försvinner de. */
  const skor = (await hamtaSkor({ ...b, fetch: sparad })).filter((s) => !oppen() || !s.exempel);
  /* Innan sajten är öppen visas exempelbutiken tills det finns två skor, så att allt går att titta på. */
  if (skor.length < 2 && !oppen()) return exempelskor;
  const finns = (s: Sko) => s.storlekar.some((x) => x.iLager);
  return medBilder([...skor.filter(finns), ...skor.filter((s) => !finns(s))]);
});

/** Skorna till listor, sökning och verktyg. */
export const allaSkor = cache(async (sprak: "sv" | "en"): Promise<Sko[]> => (await allaHela(sprak)).map(latt));

export const enSko = async (sprak: "sv" | "en", handle: string): Promise<Helsko | null> => (await allaHela(sprak)).find((s) => s.handle === handle) ?? null;

/** Alla foton av en sko, med svar på vilka som står på vit botten. Bara skons egen sida behöver veta det. */
export async function medNarbilder(sko: Helsko): Promise<Helsko> {
  const slag = await bildslag(sko.bilder.nara.map((n) => n.src));
  return { ...sko, bilder: { ...sko.bilder, nara: sko.bilder.nara.map((n) => { const v = slag.get(n.src); return !v ? n : arVit(v) ? { ...n, vitt: v } : { ...n, motiv: v }; }) } };
}

export const allVard = cache(async (sprak: "sv" | "en"): Promise<Vardvara[]> => {
  const b = butik(sprak);
  if (!b) return oppen() ? [] : exempelvard;
  /* Går vårdvarorna inte att hämta visas skon ändå. */
  return hamtaVard({ ...b, fetch: sparad }).catch(() => []);
});
