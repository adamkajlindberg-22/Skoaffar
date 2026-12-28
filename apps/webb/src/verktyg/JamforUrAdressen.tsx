"use client";

import type { Sko } from "@kardua/shopify";
import { UrAdressen, useAdress } from "@/lib/adress";
import { Jamfor } from "./Jamfor";

/* Verktyget läser vilka två skor det ska visa ur adressen. Tills den är läst visas de första. */
function Lagg({ skor }: { skor: Sko[] }) {
  const p = useAdress();
  return <Jamfor skor={skor} a={p.get("a") ?? undefined} b={p.get("b") ?? undefined} />;
}
export const JamforUrAdressen = (p: { skor: Sko[] }) => <UrAdressen><Lagg {...p} /></UrAdressen>;
