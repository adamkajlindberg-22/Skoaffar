import "server-only";
import { cache } from "react";
import { exempelskor, exempelvard, hamtaSkor, hamtaVard, type Butik, type Sko, type Vardvara } from "@kardua/shopify";

/** Shopify när nycklarna finns, annars exempelbutiken. Exemplen är märkta och går inte att köpa. */
export function butik(sprak: "sv" | "en" = "sv", ip?: string): Butik | null {
  const { SHOPIFY_DOMAN: doman, SHOPIFY_STOREFRONT_PRIVAT: nyckel, KARDUA_PROVKOP, KARDUA_OPPEN } = process.env;
  if (!doman || !nyckel) return null;
  return { doman, nyckel, sprak, ip, land: "SE", provkop: KARDUA_PROVKOP === "1" && KARDUA_OPPEN !== "1" };
}

export const allaSkor = cache(async (sprak: "sv" | "en"): Promise<Sko[]> => {
  const b = butik(sprak);
  if (!b) return exempelskor;
  /* Jämför och Svep behöver minst två skor. Tills de finns i Shopify visas exempelbutiken, som inte går att handla i. */
  const oppen = process.env.KARDUA_OPPEN === "1";
  /* Exempelskor i Shopify är till för att prova. När sajten öppnar försvinner de. */
  const skor = (await hamtaSkor(b)).filter((s) => !oppen || !s.exempel);
  return skor.length >= 2 ? skor : exempelskor;
});

/** Skon i startsidans film. Byts när filmen görs om med en sko ur sortimentet. */
export const filmsko = exempelskor.find((s) => s.handle === "omvag")!;

export const enSko = async (sprak: "sv" | "en", handle: string): Promise<Sko | null> => (await allaSkor(sprak)).find((s) => s.handle === handle) ?? null;

export const allVard = cache(async (sprak: "sv" | "en"): Promise<Vardvara[]> => {
  const b = butik(sprak);
  return b ? hamtaVard(b) : exempelvard;
});
