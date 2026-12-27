import "server-only";
import { cache } from "react";
import { exempelskor, exempelvard, hamtaSkor, hamtaVard, type Butik, type Sko, type Vardvara } from "@kardua/shopify";

/** Shopify när nycklarna finns, annars exempelbutiken. Exemplen är märkta och går inte att köpa. */
export const harShopify = () => Boolean(process.env.SHOPIFY_DOMAN && process.env.SHOPIFY_STOREFRONT_PRIVAT);

export function butik(sprak: "sv" | "en" = "sv", ip?: string): Butik | null {
  const { SHOPIFY_DOMAN: doman, SHOPIFY_STOREFRONT_PRIVAT: nyckel } = process.env;
  if (!doman || !nyckel) return null;
  return { doman, nyckel, sprak, ip, land: "SE" };
}

export const allaSkor = cache(async (sprak: "sv" | "en"): Promise<Sko[]> => {
  const b = butik(sprak);
  return b ? hamtaSkor(b) : exempelskor;
});

export const enSko = async (sprak: "sv" | "en", handle: string): Promise<Sko | null> => (await allaSkor(sprak)).find((s) => s.handle === handle) ?? null;

export const allVard = cache(async (sprak: "sv" | "en"): Promise<Vardvara[]> => {
  const b = butik(sprak);
  return b ? hamtaVard(b) : exempelvard;
});
