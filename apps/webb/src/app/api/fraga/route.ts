import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { allaHela } from "@/lib/butik";
import { enkeltRad, fastSvar, omHalsa, type Rad } from "@/lib/rad";
import { claude } from "@/lib/server/claude";
import { rensaFoto } from "@/lib/server/foto";
import { vem } from "@/lib/server/kundkonto";
import { lasForm } from "@/lib/server/kropp";
import { dra, kanRakna, type Drag } from "@/lib/server/kvot";
import { radMedAi } from "@/lib/server/rad";
import { egenBegaran } from "@/lib/server/ursprung";

export const maxDuration = 60;
const svara = (r: Rad | { fel: string }, status = 200) => NextResponse.json(r, { status, headers: { "Cache-Control": "no-store" } });
const Falt = z.object({ text: z.string().trim().max(500), sprak: z.enum(["sv", "en"]).catch("sv"), tidigare: z.array(z.string().trim().max(500)).max(4) });

/** Formulär: text, foto, sprak och upp till fyra tidigare frågor. Utan AI-nyckel svarar sökningen i stället. */
export async function POST(req: NextRequest) {
  if (!egenBegaran(req)) return svara({ fel: "ursprung" }, 403);
  const form = await lasForm(req, 13 * 1024 * 1024);
  if (form === "stor") return svara({ fel: "bild" }, 413);
  const f = Falt.safeParse({ text: form?.get("text") ?? "", sprak: form?.get("sprak"), tidigare: form?.getAll("tidigare") ?? [] });
  const fil = form?.get("foto");
  const harFoto = fil instanceof Blob && fil.size > 0;
  if (!f.success || (!f.data.text && !harFoto)) return svara({ fel: "falt" }, 400);
  const { text, sprak, tidigare } = f.data;
  if (omHalsa(text)) return svara({ ai: false, typ: "vard", svar: null, skor: [] });
  const fast = harFoto ? null : fastSvar(text);
  if (fast) return svara(fast);

  const skor = await allaHela(sprak).catch(() => null);
  if (!skor) return svara({ fel: "skor" }, 502);
  if (!claude() || !kanRakna()) return harFoto ? svara({ fel: "stangd" }, 503) : svara(enkeltRad(skor, [...tidigare, text]));
  const foto = harFoto ? await rensaFoto(fil, 1200) : null;
  if (harFoto && !foto) return svara({ fel: "bild" }, 422);
  let drag: Drag | null = null;
  try {
    drag = await dra("fraga", 1, await vem(req.nextUrl.origin), req);
    if (!drag.ok) return foto ? svara({ fel: "tak" }, 429) : svara(enkeltRad(skor, [...tidigare, text]));
    const rad = await radMedAi(skor, { text, tidigare, foto, sprak });
    if (rad) return svara(rad);
  } catch (e) {
    console.error("Fråga:", e instanceof Error ? e.message : "okänt fel");
  }
  /* Kunden ska inte bli av med en fråga för att AI:n inte svarade. */
  if (drag?.ok) await drag.ater().catch(() => {});
  return foto ? svara({ fel: "nat" }, 502) : svara(enkeltRad(skor, [...tidigare, text]));
}
