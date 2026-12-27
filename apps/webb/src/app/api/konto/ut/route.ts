import { NextResponse, type NextRequest } from "next/server";
import { egenVag, loggaUt, sajt } from "@/lib/server/kundkonto";
import { egenBegaran } from "@/lib/server/ursprung";

export async function POST(req: NextRequest) {
  if (!egenBegaran(req)) return NextResponse.json({ fel: "ursprung" }, { status: 403 });
  const till = egenVag(req.nextUrl.searchParams.get("till"));
  return NextResponse.json({ till: await loggaUt(req.nextUrl.origin, till).catch(() => new URL(till, sajt(req.nextUrl.origin)).toString()) });
}
