import "server-only";
import { cache } from "react";
import { exempelskor, exempelvard, hamtaSkor, hamtaVard, latt, type Butik, type Helsko, type Sko, type Vardvara } from "@kardua/shopify";
import { arVit, bildslag } from "@/lib/server/bildslag";

/** Sajten är öppen för riktiga kunder. Då visas aldrig en exempelsko någonstans. */
export const oppen = () => process.env.KARDUA_OPPEN === "1";

/** Skorna sparas tio minuter. Shopify hör av sig när något ändras, se api/shopify, och då hämtas de om direkt. */
export const SKOMARKE = "skor";
const sparad: typeof fetch = (adress, val) => fetch(adress, { ...val, cache: "force-cache", next: { revalidate: 600, tags: [SKOMARKE] } });

/** Shopify när nycklarna finns, annars exempelbutiken. Exemplen är märkta och går inte att köpa. */
export function butik(sprak: "sv" | "en" = "sv", ip?: string): Butik | null {
  const { SHOPIFY_DOMAN: doman, SHOPIFY_STOREFRONT_PRIVAT: nyckel, KARDUA_PROVKOP } = process.env;
  if (!doman || !nyckel) return null;
  return { doman, nyckel, sprak, ip, land: "SE", provkop: KARDUA_PROVKOP === "1" && !oppen() };
}

/** Produktbilder på vit botten märks ut, och ett parfoto på vit botten räknas inte som en miljö. */
async function medBilder(skor: Helsko[]): Promise<Helsko[]> {
  const slag = await bildslag(skor.flatMap((s) => [s.bilder.kort, s.bilder.par]));
  return skor.map((s) => {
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
