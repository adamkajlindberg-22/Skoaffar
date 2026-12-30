import { NextResponse } from "next/server";
import { enSko, medNarbilder } from "@/lib/butik";

/* Färdig på servern, precis som listan. Byts när Shopify säger till. */
export const revalidate = 600;
export const generateStaticParams = () => [];

/** En sko med allt som står på dess egen sida: texten, alla foton och tillverkaren. Appen hämtar den när skon öppnas. */
export async function GET(_: Request, { params }: { params: Promise<{ sprak: string; handle: string }> }) {
  const { sprak, handle } = await params;
  if (sprak !== "sv" && sprak !== "en") return NextResponse.json({ fel: "sprak" }, { status: 404 });
  try {
    const sko = await enSko(sprak, decodeURIComponent(handle));
    return sko ? NextResponse.json({ sko: await medNarbilder(sko) }) : NextResponse.json({ fel: "saknas" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ fel: "skor" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
