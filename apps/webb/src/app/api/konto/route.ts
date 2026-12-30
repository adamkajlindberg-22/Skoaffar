import { NextResponse, type NextRequest } from "next/server";
import { harKonto, kontot } from "@/lib/server/kundkonto";

/** Vem som är inloggad och kundens ordrar. */
export async function GET(req: NextRequest) {
  const huvud = { "Cache-Control": "no-store" };
  if (!harKonto()) return NextResponse.json({ oppet: false, inloggad: false }, { headers: huvud });
  try {
    const k = await kontot(req.nextUrl.origin);
    if (!k) return NextResponse.json({ oppet: true, inloggad: false }, { headers: huvud });
    return NextResponse.json({ oppet: true, inloggad: true, namn: k.namn, epost: k.epost, ordrar: k.ordrar }, { headers: huvud });
  } catch {
    return NextResponse.json({ fel: "nat" }, { status: 502, headers: huvud });
  }
}
