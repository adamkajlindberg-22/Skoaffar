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

/** Kundens adress som webbhotellet ser den. Används bara till spärrar och sparas aldrig i klartext. */
export const ipAv = (req: NextRequest) => req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "okand";
