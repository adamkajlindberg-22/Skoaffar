import { NextResponse } from "next/server";
import { allaSkor } from "@/lib/butik";

/* Färdig på servern, så att alla kunder får samma svar direkt. Byts när Shopify säger till. */
export const revalidate = 600;
export const generateStaticParams = () => [{ sprak: "sv" }, { sprak: "en" }];

/** Hela sortimentet, utan det som bara står på skornas egna sidor. */
export async function GET(_: Request, { params }: { params: Promise<{ sprak: string }> }) {
  const { sprak } = await params;
  if (sprak !== "sv" && sprak !== "en") return NextResponse.json({ fel: "sprak" }, { status: 404 });
  /* Felet fångas inte. Kastar vi behåller Next den förra listan och försöker igen om en stund. Ett svar med felet i hade sparats i stället. */
  return NextResponse.json({ skor: await allaSkor(sprak) });
}
