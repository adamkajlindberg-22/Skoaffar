import { NextResponse, type NextRequest } from "next/server";
import { sajt, slutforInloggning } from "@/lib/server/kundkonto";

export async function GET(req: NextRequest) {
  const { searchParams: p, origin } = req.nextUrl;
  const code = p.get("code");
  const state = p.get("state");
  try {
    if (!code || !state) throw new Error("avbruten");
    return NextResponse.redirect(new URL(`${await slutforInloggning(origin, code, state)}?in=1`, sajt(origin)));
  } catch {
    return NextResponse.redirect(new URL("/sv/konto?fel=avbruten", sajt(origin)));
  }
}
