import { NextResponse, type NextRequest } from "next/server";
import { allaSkor } from "@/lib/butik";

export async function GET(req: NextRequest) {
  const sprak = req.nextUrl.searchParams.get("sprak") === "en" ? "en" : "sv";
  try {
    return NextResponse.json({ skor: await allaSkor(sprak) }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=600, stale-while-revalidate=3600" } });
  } catch {
    return NextResponse.json({ fel: "skor" }, { status: 502 });
  }
}
