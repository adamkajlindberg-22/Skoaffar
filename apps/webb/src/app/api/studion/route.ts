import { NextResponse, type NextRequest } from "next/server";
import { enSko } from "@/lib/butik";
import { hamtaBild, rensaFoto, somData } from "@/lib/server/foto";
import { granska } from "@/lib/server/granska";
import { sajt, vem } from "@/lib/server/kundkonto";
import { dra, kanRakna, kvar } from "@/lib/server/kvot";
import { fritt, harMiljoer, iMiljo, platser, prova, studionOppen, type Plats } from "@/lib/server/studio";
import { egenBegaran } from "@/lib/server/ursprung";

export const maxDuration = 120;
const inteSpara = { "Cache-Control": "no-store" };
const nej = (fel: string, status: number) => NextResponse.json({ fel }, { status, headers: inteSpara });
const oppen = () => studionOppen() && kanRakna();

/** Vad som är öppet och hur många bilder som är kvar. */
export async function GET(req: NextRequest) {
  if (!oppen()) return NextResponse.json({ oppen: false, miljoer: false, kvar: 0 }, { headers: inteSpara });
  try {
    const v = await vem(req.nextUrl.origin);
    return NextResponse.json({ oppen: true, miljoer: harMiljoer(), kvar: await kvar("studion", v, req), konto: v.kundId !== null }, { headers: inteSpara });
  } catch {
    return nej("nat", 502);
  }
}

/** Formulär: foto, sko (handle), lage (prova | miljo | fritt), plats, onskan. Svarar { bild, kvar }. Inget sparas hos oss. */
export async function POST(req: NextRequest) {
  if (!egenBegaran(req)) return nej("ursprung", 403);
  if (!oppen()) return nej("stangd", 503);
  if (Number(req.headers.get("content-length") ?? 0) > 13 * 1024 * 1024) return nej("stor", 413);
  const form = await req.formData().catch(() => null);
  const fil = form?.get("foto");
  const lage = String(form?.get("lage") ?? "prova");
  const plats = String(form?.get("plats") ?? "") as Plats;
  const onskan = lage === "fritt" ? String(form?.get("onskan") ?? "").trim().slice(0, 300) : null;
  const sko = await enSko("sv", String(form?.get("sko") ?? ""));
  if (!(fil instanceof Blob) || !sko || !["prova", "miljo", "fritt"].includes(lage) || (lage === "miljo" && !Object.hasOwn(platser, plats)) || (lage === "fritt" && !onskan)) return nej("falt", 400);
  if (lage !== "prova" && !harMiljoer()) return nej("stangd", 503);
  const foto = await rensaFoto(fil);
  if (!foto) return nej("bild", 422);

  const ursprung = req.nextUrl.origin;
  let drag;
  try {
    drag = await dra("studion", 1, await vem(ursprung), req);
  } catch {
    return nej("nat", 502);
  }
  if (!drag.ok) return nej(drag.stopp, 429);
  try {
    const g = await granska(foto, onskan);
    if (g.foto !== "ok" || g.onskan !== "ok") {
      await drag.ater();
      return nej(g.foto !== "ok" ? g.foto : "onskan", 422);
    }
    const hem = sajt(ursprung);
    const [f, s] = [somData(foto), await hamtaBild(sko.bilder.kort, hem)];
    const bild = lage === "prova" ? await prova(f, s) : lage === "miljo" ? await iMiljo(f, s, await hamtaBild(platser[plats].bild, hem), plats) : await fritt(f, s, onskan!);
    return NextResponse.json({ bild, kvar: drag.kvar }, { headers: inteSpara });
  } catch (e) {
    console.error("Studion:", e instanceof Error ? e.message : "okänt fel");
    await drag.ater().catch(() => {});
    return nej("nat", 502);
  }
}
