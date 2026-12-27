import { andraRad, exempelskor, exempelvard, hamtaKorg, laggTill, skapaKorg, type Korg, type Korgrad } from "@kardua/shopify";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { butik } from "@/lib/butik";
import { egenBegaran, ipAv } from "@/lib/server/ursprung";

const KAKA = "kardua_korg";
const TEST = "kardua_exempelkorg";
const val = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 14 } as const;
const svara = (korg: Korg | null) => NextResponse.json({ korg }, { headers: { "Cache-Control": "no-store" } });

const Lagg = z.object({ variantId: z.string().min(3).max(200) });
const Andra = z.object({ radId: z.string().min(1).max(300), antal: z.number().int().min(0).max(10), variantId: z.string().max(200).optional() });

/* Exempelbutikens korg ligger i en kaka så att allt går att prova utan Shopify. */
type Exempelrad = [variantId: string, antal: number];
function lasExempel(text: string | undefined): Exempelrad[] {
  try {
    return z.array(z.tuple([z.string().max(120), z.number().int().min(1).max(10)])).max(20).parse(JSON.parse(text ?? "[]"));
  } catch {
    return [];
  }
}
function exempelkorg(rader: Exempelrad[]): Korg {
  const klara: Korgrad[] = rader.flatMap(([variantId, antal]): Korgrad[] => {
    const sko = exempelskor.find((s) => s.storlekar.some((x) => x.variantId === variantId));
    if (sko) return [{ id: variantId, variantId, handle: sko.handle, namn: sko.namn, detalj: sko.rubrik, eu: sko.storlekar.find((x) => x.variantId === variantId)!.eu, antal, pris: sko.pris, bild: sko.bilder.kort, leveransdagar: sko.leveransdagar, leverantor: sko.leverantor }];
    const vard = exempelvard.find((v) => v.variantId === variantId);
    if (vard) return [{ id: variantId, variantId, handle: vard.handle, namn: vard.namn.sv, detalj: vard.varfor, eu: null, antal, pris: vard.pris, bild: null, leveransdagar: [6, 10] as const, leverantor: "a" }];
    return [];
  });
  return { id: "exempel", rader: klara, summa: { belopp: klara.reduce((s, r) => s + r.pris.belopp * r.antal, 0), valuta: "SEK" }, kassa: null, exempel: true };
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
    const rader = lasExempel(kakor.get(TEST)?.value);
    const finns = rader.find((r) => r[0] === data.variantId);
    if (finns) finns[1] = Math.min(10, finns[1] + 1);
    else rader.push([data.variantId, 1]);
    const korg = exempelkorg(rader);
    if (!korg.rader.some((r) => r.variantId === data.variantId)) return NextResponse.json({ fel: "saknas" }, { status: 404 });
    kakor.set(TEST, JSON.stringify(korg.rader.map((r) => [r.variantId, r.antal])), val);
    return svara(korg);
  }
  try {
    const id = kakor.get(KAKA)?.value;
    /* En korg som gått ut hos Shopify ersätts med en ny i stället för att ge fel. */
    const korg = (id && (await laggTill(b, id, data.variantId).catch(() => null))) || (await skapaKorg(b, data.variantId));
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
    const rader = lasExempel(kakor.get(TEST)?.value).flatMap((r): Exempelrad[] => (r[0] !== data.radId ? [r] : data.antal ? [[data.variantId ?? r[0], data.antal]] : []));
    const korg = exempelkorg(rader);
    kakor.set(TEST, JSON.stringify(rader), val);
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
