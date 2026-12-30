import { NextResponse, type NextRequest } from "next/server";
import { Avvisad, resansMal, sajt, slutforInloggning } from "@/lib/server/kundkonto";

export async function GET(req: NextRequest) {
  const { searchParams: p, origin } = req.nextUrl;
  const code = p.get("code");
  const state = p.get("state");
  const till = await resansMal();
  try {
    if (!code || !state) throw new Avvisad("avbruten");
    return NextResponse.redirect(new URL(`${await slutforInloggning(origin, code, state)}?in=1`, sajt(origin)));
  } catch (e) {
    return NextResponse.redirect(new URL(`${till}?fel=${e instanceof Avvisad ? "avbruten" : "nat"}`, sajt(origin)));
  }
}
