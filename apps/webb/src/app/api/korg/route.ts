import { andraRad, Shopifyfel, type Korg } from "@kardua/shopify";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { butik } from "@/lib/butik";
import { andraExempel, exempelkorg, laggExempel, raderAv, type Exempelrad } from "@/lib/exempelkorg";
import { kakval, KORGKAKA, lagg, minKorg, sprakAv, svaraKorg } from "@/lib/server/korg";
import { lasJson } from "@/lib/server/kropp";
import { egenBegaran, ipAv } from "@/lib/server/ursprung";

const TEST = "kardua_exempelkorg";
const fel = (sort: string, status: number) => NextResponse.json({ fel: sort }, { status, headers: { "Cache-Control": "no-store" } });

const Lagg = z.object({ variantId: z.string().min(3).max(200), antal: z.number().int().min(1).max(10).default(1) });
const Andra = z.object({ radId: z.string().min(1).max(300), /* Fler än tio går att få genom att trycka Köp flera gånger, och då måste det gå att minska. */ antal: z.number().int().min(0).max(99), variantId: z.string().max(200).optional() });

/* Exempelbutikens korg ligger i en kaka. */
function lasExempel(text: string | undefined): Exempelrad[] {
  try {
    return z.array(z.tuple([z.string().max(120), z.number().int().min(1).max(10)])).max(20).parse(JSON.parse(text ?? "[]"));
  } catch {
    return [];
  }
}
async function sparaExempel(korg: Korg) {
  (await cookies()).set(TEST, JSON.stringify(raderAv(korg)), kakval);
  return svaraKorg(korg, "sv");
}
/** Storleken är slut: det säger vi, i stället för att bara säga att det gick fel. */
const varfor = (e: unknown) => {
  const varning = e instanceof Shopifyfel && (e.detaljer as { varning?: string } | undefined)?.varning;
  return varning ? fel(varning, 409) : fel("korg", 502);
};

export async function GET(req: NextRequest) {
  const sprak = sprakAv(req);
  const b = butik(sprak, ipAv(req));
  if (!b) return svaraKorg(exempelkorg(lasExempel((await cookies()).get(TEST)?.value)), sprak);
  try {
    return await svaraKorg(await minKorg(b), sprak);
  } catch {
    return fel("korg", 502);
  }
}

export async function POST(req: NextRequest) {
  if (!egenBegaran(req)) return fel("ursprung", 403);
  const { data } = Lagg.safeParse(await lasJson(req));
  if (!data) return fel("indata", 400);
  const sprak = sprakAv(req);
  const b = butik(sprak, ipAv(req));
  if (!b) {
    const korg = laggExempel(lasExempel((await cookies()).get(TEST)?.value), data.variantId, data.antal);
    return korg ? sparaExempel(korg) : fel("saknas", 404);
  }
  try {
    return await svaraKorg(await lagg(b, data), sprak);
  } catch (e) {
    return varfor(e);
  }
}

export async function PATCH(req: NextRequest) {
  if (!egenBegaran(req)) return fel("ursprung", 403);
  const { data } = Andra.safeParse(await lasJson(req));
  if (!data) return fel("indata", 400);
  const kakor = await cookies();
  const sprak = sprakAv(req);
  const b = butik(sprak, ipAv(req));
  if (!b) return sparaExempel(andraExempel(lasExempel(kakor.get(TEST)?.value), data.radId, data.antal, data.variantId));
  const id = kakor.get(KORGKAKA)?.value;
  if (!id) return svaraKorg(null, sprak);
  try {
    return await svaraKorg(await andraRad(b, id, data.radId, data.antal, data.variantId), sprak);
  } catch (e) {
    return varfor(e);
  }
}
