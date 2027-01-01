import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { databas } from "@/lib/server/data";
import { session } from "@/lib/server/kundkonto";
import { lasJson } from "@/lib/server/kropp";
import { egenBegaran } from "@/lib/server/ursprung";

const datum = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const id = z.string().min(1).max(64);
const fot = z.object({ langd: z.number().min(100).max(360), bredd: z.number().min(40).max(160).optional(), fel: z.number().min(0).max(20) });
const svar = z.enum(["for_liten", "lite_liten", "perfekt", "lite_stor", "for_stor"]);
const andel = z.number().min(0).max(20);
const Kund = z.object({
  aktiv: id.nullable(),
  stad: z.string().max(40).nullable(),
  personer: z.array(z.object({ id, namn: z.string().max(40), par: z.object({ vanster: fot, hoger: fot, metod: z.string().max(20) }), uppdaterad: z.string().max(40) })).max(50),
  hylla: z.array(z.object({
    id, handle: z.string().max(255).nullable(), namn: z.string().min(1).max(80), bild: z.string().max(600_000).regex(/^(\/bilder\/|https:\/\/cdn\.shopify\.com\/|data:image\/jpeg;base64,)/).nullable(), form: z.enum(["lag", "hog", "ballerina", "hel", "skaft"]).nullable(),
    vitt: z.object({ x: andel, y: andel, b: andel, h: andel, form: andel, ljus: andel }).nullable().optional(), typ: z.string().max(20).nullable().optional(), farg: z.string().max(20).nullable().optional(),
    eu: z.number().min(15).max(55).nullable(), inre: z.number().min(80).max(420).nullable().optional(), pris: z.number().min(0).max(99_999).nullable(), material: z.string().max(30), vader: z.array(z.string().max(20)).max(8), underlag: z.array(z.string().max(20)).max(8),
    burna: z.array(datum).max(3000), forut: z.number().int().min(0).max(5000), vardad: datum.nullable(), paVag: z.boolean(), kom: datum.nullable().optional(), tillagd: datum, svar: svar.nullable(),
  })).max(1000),
  /* Hellre de senaste än ingenting: en lång lista får aldrig stoppa resten från att sparas. */
  svep: z.array(z.object({ handle: z.string().max(255), ja: z.boolean() })).max(20_000).transform((s) => s.slice(-2000)),
});

const nej = (fel: string, status: number) => NextResponse.json({ fel }, { status, headers: { "Cache-Control": "no-store" } });

async function kund(req: NextRequest) {
  const db = databas();
  if (!db) return { nej: nej("inloggning", 401) };
  try {
    const s = await session(req.nextUrl.origin);
    return s ? { db, id: s.kundId } : { nej: nej("inloggning", 401) };
  } catch { return { nej: nej("nat", 502) }; }
}

export async function GET(req: NextRequest) {
  const k = await kund(req);
  if (k.nej) return k.nej;
  const { data, error } = await k.db.rpc("hamta_kund", { p_kund: k.id });
  if (error) return nej("nat", 502);
  const { version = "", personer = [], ...resten } = (data ?? {}) as { version?: string; personer?: { uppdaterad: string }[] };
  /* Databasen skriver tiden på sitt sätt. Skiljer den sig från det kunden sparade ser kontot ändrat ut, och då laddas allt upp igen på varje sida. */
  const medTid = personer.map((p) => ({ ...p, uppdaterad: new Date(p.uppdaterad).toISOString() }));
  return NextResponse.json({ data: data ? { ...resten, personer: medTid } : null, version }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: NextRequest) {
  if (!egenBegaran(req)) return nej("ursprung", 403);
  const k = await kund(req);
  if (k.nej) return k.nej;
  const kropp = Kund.safeParse(await lasJson(req, 8_000_000));
  if (!kropp.success) return nej("falt", 400);
  const { error } = await k.db.rpc("spara_kund", { p_kund: k.id, p_data: kropp.data, p_sprak: req.nextUrl.searchParams.get("sprak") === "en" ? "en" : "sv", p_version: req.nextUrl.searchParams.get("version") });
  /* En annan enhet har sparat sedan den här hämtade. */
  if (error?.code === "KV409") return nej("andrat", 409);
  return error ? nej("nat", 502) : NextResponse.json({ ok: true });
}

/** Raderar allt Kardua har sparat om kunden. Ordrarna ligger kvar hos Shopify, eftersom bokföringen kräver det. */
export async function DELETE(req: NextRequest) {
  if (!egenBegaran(req)) return nej("ursprung", 403);
  const k = await kund(req);
  if (k.nej) return k.nej;
  const { error } = await k.db.from("profil").delete().eq("kund_id", k.id);
  return error ? nej("nat", 502) : NextResponse.json({ ok: true });
}
