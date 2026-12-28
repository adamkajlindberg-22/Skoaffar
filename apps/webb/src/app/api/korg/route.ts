import { andraRad, hamtaKorg, laggTill, skapaKorg, type Korg } from "@kardua/shopify";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { butik } from "@/lib/butik";
import { andraExempel, exempelkorg, laggExempel, raderAv, type Exempelrad } from "@/lib/exempelkorg";
import { egenBegaran, ipAv } from "@/lib/server/ursprung";

const KAKA = "kardua_korg";
const TEST = "kardua_exempelkorg";
const val = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 14 } as const;
const svara = (korg: Korg | null) => NextResponse.json({ korg }, { headers: { "Cache-Control": "no-store" } });

const Lagg = z.object({ variantId: z.string().min(3).max(200), antal: z.number().int().min(1).max(10).default(1) });
const Andra = z.object({ radId: z.string().min(1).max(300), antal: z.number().int().min(0).max(10), variantId: z.string().max(200).optional() });

/* Exempelbutikens korg ligger i en kaka. */
function lasExempel(text: string | undefined): Exempelrad[] {
  try {
    return z.array(z.tuple([z.string().max(120), z.number().int().min(1).max(10)])).max(20).parse(JSON.parse(text ?? "[]"));
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const kakor = await cookies();
  const b = butik("sv", ipAv(req));
  if (!b) return svara(exempelkorg(lasExempel(kakor.get(TEST)?.value)));
  const id = kakor.get(KAKA)?.value;
  if (!id) return svara(null);
  try {
    return svara(await hamtaKorg(b, id));
  } catch {
    return NextResponse.json({ fel: "korg" }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  if (!egenBegaran(req)) return NextResponse.json({ fel: "ursprung" }, { status: 403 });
  const { data } = Lagg.safeParse(await req.json().catch(() => null));
  if (!data) return NextResponse.json({ fel: "indata" }, { status: 400 });
  const kakor = await cookies();
  const b = butik("sv", ipAv(req));
  if (!b) {
    const korg = laggExempel(lasExempel(kakor.get(TEST)?.value), data.variantId, data.antal);
    if (!korg) return NextResponse.json({ fel: "saknas" }, { status: 404 });
    kakor.set(TEST, JSON.stringify(raderAv(korg)), val);
    return svara(korg);
  }
  try {
    const id = kakor.get(KAKA)?.value;
    /* En korg som gått ut hos Shopify ersätts med en ny i stället för att ge fel. */
    const korg = (id && (await laggTill(b, id, data.variantId, data.antal).catch(() => null))) || (await skapaKorg(b, data.variantId, data.antal));
    kakor.set(KAKA, korg.id, val);
    return svara(korg);
  } catch {
    return NextResponse.json({ fel: "korg" }, { status: 502 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!egenBegaran(req)) return NextResponse.json({ fel: "ursprung" }, { status: 403 });
  const { data } = Andra.safeParse(await req.json().catch(() => null));
  if (!data) return NextResponse.json({ fel: "indata" }, { status: 400 });
  const kakor = await cookies();
  const b = butik("sv", ipAv(req));
  if (!b) {
    const korg = andraExempel(lasExempel(kakor.get(TEST)?.value), data.radId, data.antal, data.variantId);
    kakor.set(TEST, JSON.stringify(raderAv(korg)), val);
    return svara(korg);
  }
  const id = kakor.get(KAKA)?.value;
  if (!id) return svara(null);
  try {
    return svara(await andraRad(b, id, data.radId, data.antal, data.variantId));
  } catch {
    return NextResponse.json({ fel: "korg" }, { status: 502 });
  }
}
