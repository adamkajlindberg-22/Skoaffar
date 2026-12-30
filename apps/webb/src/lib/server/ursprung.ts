import "server-only";
import type { NextRequest } from "next/server";

/** Skrivande anrop får bara komma från vår egen sida eller vår app. */
export function egenBegaran(req: NextRequest): boolean {
  const ursprung = req.headers.get("origin");
  if (!ursprung) return req.headers.get("sec-fetch-site") !== "cross-site";
  try {
    /* Bakom en mellanserver, som i GitHub Codespaces, står adressen i det ena eller det andra. Ingen främmande sida kan sätta dem. */
    return [req.headers.get("x-forwarded-host"), req.headers.get("host")].includes(new URL(ursprung).host);
  } catch {
    return false;
  }
}

/**
 * Kundens adress som värden ser den. Används bara till spärrar och sparas aldrig i klartext.
 * Kunden kan skriva vad som helst i de här raderna, så vi läser bara den som vår egen värd skriver:
 * Vercels när vi ligger där, annars den i KARDUA_IP_HUVUD, annars det sista i x-forwarded-for, som närmaste mellanserver lade till.
 */
export const ipAv = (req: Pick<NextRequest, "headers">) => {
  const egen = process.env.KARDUA_IP_HUVUD || (process.env.VERCEL ? "x-vercel-forwarded-for" : null);
  return (egen ? req.headers.get(egen)?.split(",")[0] : req.headers.get("x-forwarded-for")?.split(",").at(-1))?.trim() || "okand";
};
