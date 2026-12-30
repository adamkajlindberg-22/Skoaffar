import { NextResponse } from "next/server";
import { kanBevaka } from "@/lib/server/bevakning";
import { claude } from "@/lib/server/claude";
import { harKonto } from "@/lib/server/kundkonto";
import { kanRakna } from "@/lib/server/kvot";
import { studionOppen } from "@/lib/server/studio";

/** Vad som är igång just nu. Sidorna läser det innan de lovar något, så att ingen möter en stängd dörr. */
export function GET() {
  return NextResponse.json(
    { ai: !!claude() && kanRakna(), konto: harKonto(), studio: studionOppen() && kanRakna(), vader: !!process.env.KARDUA_VADERKONTAKT, bevaka: kanBevaka() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
