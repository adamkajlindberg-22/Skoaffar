import { kopplaKund, skapaKorg } from "@kardua/shopify";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { butik } from "@/lib/butik";
import { kakval, KORGKAKA, KUNDKAKA, minKorg, sprakAv, svaraKorg } from "@/lib/server/korg";
import { session } from "@/lib/server/kundkonto";
import { egenBegaran, ipAv } from "@/lib/server/ursprung";

/** Vägen till Shopifys kassa. Adressen hämtas först när kunden går dit, så att den är färsk, på rätt språk och hör till rätt konto. */
export async function POST(req: NextRequest) {
  if (!egenBegaran(req)) return NextResponse.json({ fel: "ursprung" }, { status: 403 });
  const sprak = sprakAv(req);
  const b = butik(sprak, ipAv(req));
  if (!b) return NextResponse.json({ fel: "stangd" }, { status: 409 });
  const kakor = await cookies();
  try {
    let korg = await minKorg(b);
    if (!korg?.rader.length) return await svaraKorg(korg, sprak, { fel: "tom" }, 409);
    if (korg.rader.some((r) => r.slut)) return await svaraKorg(korg, sprak, { fel: "slutrad" }, 409);
    /* undefined: kontot går inte att nå. Då rör vi inte korgen, och köpet går vidare. */
    const s = await session(req.nextUrl.origin).catch(() => undefined);
    if (s) {
      /* Går det inte att koppla kontot handlar kunden som gäst. Köpet är viktigare. */
      const kopplad = await kopplaKund(b, korg.id, s.tillgang).catch(() => null);
      if (kopplad) { korg = kopplad; kakor.set(KUNDKAKA, "1", kakval); }
    } else if (s === null && kakor.get(KUNDKAKA)) {
      korg = await skapaKorg(b, korg.rader);
      kakor.set(KORGKAKA, korg.id, kakval);
      kakor.set(KUNDKAKA, "", { ...kakval, maxAge: 0 });
    }
    if (!korg.kassa?.startsWith("http")) return await svaraKorg(korg, sprak, { fel: "stangd" }, 409);
    return NextResponse.json({ kassa: korg.kassa }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ fel: "kassa" }, { status: 502 });
  }
}
