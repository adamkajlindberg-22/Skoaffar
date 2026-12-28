import { createHmac, timingSafeEqual } from "node:crypto";

/** Är meddelandet verkligen från Shopify? De signerar det med en hemlighet som bara vi och de har. */
export function arFranShopify(kropp: Buffer, signatur: string | null, hemlighet: string): boolean {
  if (!signatur) return false;
  const ratt = createHmac("sha256", hemlighet).update(kropp).digest();
  const fick = Buffer.from(signatur, "base64");
  return fick.length === ratt.length && timingSafeEqual(fick, ratt);
}
