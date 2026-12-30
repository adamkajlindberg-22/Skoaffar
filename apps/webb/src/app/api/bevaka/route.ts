import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { enSko } from "@/lib/butik";
import { bevaka, kanBevaka } from "@/lib/server/bevakning";
import { broms } from "@/lib/server/kvot";
import { lasJson } from "@/lib/server/kropp";
import { egenBegaran } from "@/lib/server/ursprung";

const Onskan = z.object({ epost: z.email().max(200), handle: z.string().min(1).max(255).regex(/^[\p{L}\p{N}-]+$/u), eu: z.number().min(15).max(55), sprak: z.enum(["sv", "en"]).default("sv") });
const nej = (fel: string, status: number) => NextResponse.json({ fel }, { status });

/** Säg till när storleken finns. Ett mejl, och sedan tas adressen bort. */
export async function POST(req: NextRequest) {
  if (!egenBegaran(req)) return nej("ursprung", 403);
  if (!kanBevaka()) return nej("stangt", 503);
  const f = Onskan.safeParse(await lasJson(req));
  if (!f.success) return nej("falt", 400);
  if (await broms("bevaka", 30, req)) return nej("tak", 429);
  const sko = await enSko(f.data.sprak, f.data.handle).catch(() => null);
  const storlek = sko?.storlekar.find((x) => x.eu === f.data.eu);
  if (!storlek) return nej("falt", 400);
  /* Den hann komma tillbaka medan sidan låg öppen. */
  if (storlek.iLager) return NextResponse.json({ finns: true });
  return (await bevaka(f.data)) ? NextResponse.json({ ok: true }) : nej("nat", 502);
}
