import { NextResponse, type NextRequest } from "next/server";
import { harKonto, kontouppgifter, session } from "@/lib/server/kundkonto";

/** Vem som är inloggad och kundens ordrar. */
export async function GET(req: NextRequest) {
  const huvud = { "Cache-Control": "no-store" };
  if (!harKonto()) return NextResponse.json({ oppet: false, inloggad: false }, { headers: huvud });
  const s = await session(req.nextUrl.origin);
  if (!s) return NextResponse.json({ oppet: true, inloggad: false }, { headers: huvud });
  try {
    const { namn, epost, ordrar } = await kontouppgifter(s);
    return NextResponse.json({ oppet: true, inloggad: true, namn, epost, ordrar }, { headers: huvud });
  } catch {
    return NextResponse.json({ fel: "nat" }, { status: 502, headers: huvud });
  }
}
