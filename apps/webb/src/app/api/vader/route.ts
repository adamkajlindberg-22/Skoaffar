import { NextResponse, type NextRequest } from "next/server";
import { arStad } from "@/lib/stader";
import { hamtaVader } from "@/lib/server/vader";

export async function GET(req: NextRequest) {
  const stad = req.nextUrl.searchParams.get("stad");
  if (!arStad(stad)) return NextResponse.json({ fel: "stad" }, { status: 400 });
  const dag = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date());
  try {
    return NextResponse.json({ dag, timmar: await hamtaVader(stad, dag) }, { headers: { "Cache-Control": "public, max-age=600, s-maxage=1800" } });
  } catch {
    return NextResponse.json({ fel: "vader" }, { status: 502 });
  }
}
