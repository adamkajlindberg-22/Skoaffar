import "server-only";
import { hamtaKorg, laggTill, skapaKorg, type Butik, type Korg, type Korgvara } from "@kardua/shopify";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { allaSkor } from "../butik";
import { baraHttps } from "./kakor";

/** Shopifys korg. Kunden har bara dess nummer, i en kaka som sidans kod inte kan läsa. */
export const KORGKAKA = "kardua_korg";
/** Korgen har varit kopplad till ett konto. Loggar kunden ut får nästa person vid datorn inte dess kassa. */
export const KUNDKAKA = "kardua_korgkund";
export const kakval = { httpOnly: true, sameSite: "lax", secure: baraHttps, path: "/", maxAge: 60 * 60 * 24 * 14 } as const;

export const sprakAv = (req: NextRequest) => (req.nextUrl.searchParams.get("sprak") === "en" ? "en" : "sv") as "sv" | "en";

/** Raden får samma namn, bild och adress som skon har i butiken. Går skorna inte att hämta duger det Shopify sa om raden. */
export async function somVisas(korg: Korg | null, sprak: "sv" | "en"): Promise<Korg | null> {
  if (!korg?.rader.length || korg.id === "exempel") return korg;
  const skor = await allaSkor(sprak).catch(() => []);
  return { ...korg, rader: korg.rader.map((r) => {
    const sko = skor.find((s) => s.handle === r.handle);
    return sko ? { ...r, namn: sko.namn, detalj: sko.rubrik, bild: sko.bilder.kort, kategori: sko.kategori, ...(sko.bilder.vitt && { vitt: sko.bilder.vitt }) } : r;
  }) };
}

export const svaraKorg = async (korg: Korg | null, sprak: "sv" | "en", mer: object = {}, status = 200) => NextResponse.json({ korg: await somVisas(korg, sprak), ...mer }, { status, headers: { "Cache-Control": "no-store" } });

/** Den nuvarande korgen. En betald korg finns inte längre hos Shopify, och då glöms numret. */
export async function minKorg(b: Butik): Promise<Korg | null> {
  const kakor = await cookies();
  const id = kakor.get(KORGKAKA)?.value;
  if (!id) return null;
  const korg = await hamtaKorg(b, id);
  /* Fjorton dagar räknas från senaste besöket, inte från första varan. */
  for (const k of [KORGKAKA, KUNDKAKA]) { const v = kakor.get(k)?.value; if (!korg) kakor.set(k, "", { ...kakval, maxAge: 0 }); else if (v) kakor.set(k, v, kakval); }
  return korg;
}

/** Lägger varan i kundens korg, eller i en ny om den gamla är betald eller har gått ut. */
export async function lagg(b: Butik, vara: Korgvara): Promise<Korg> {
  const kakor = await cookies();
  const id = kakor.get(KORGKAKA)?.value;
  if (id) {
    try {
      const korg = await laggTill(b, id, [vara]);
      kakor.set(KORGKAKA, id, kakval);
      return korg;
    } catch (e) {
      /* Finns korgen kvar var det något annat som gick fel. Då får kunden inte bli av med det som redan ligger där. */
      if (await hamtaKorg(b, id)) throw e;
    }
  }
  const korg = await skapaKorg(b, [vara]);
  kakor.set(KORGKAKA, korg.id, kakval);
  kakor.set(KUNDKAKA, "", { ...kakval, maxAge: 0 });
  return korg;
}
