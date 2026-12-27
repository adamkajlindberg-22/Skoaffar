import { NextResponse, type NextRequest } from "next/server";
import { borjaInloggning, egenVag, harKonto } from "@/lib/server/kundkonto";

/** Skickar kunden till Shopifys inloggning. */
export async function GET(req: NextRequest) {
  const till = egenVag(req.nextUrl.searchParams.get("till"));
  const hem = (fel: string) => NextResponse.redirect(new URL(`${till}?fel=${fel}`, req.nextUrl.origin));
  if (!harKonto()) return hem("stangt");
  try {
    return NextResponse.redirect(await borjaInloggning(req.nextUrl.origin, till));
  } catch {
    return hem("nat");
  }
}
