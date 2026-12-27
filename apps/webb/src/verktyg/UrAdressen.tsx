"use client";

import type { Sko } from "@kardua/shopify";
import type { ReactNode } from "react";
import { UrAdressen, useAdress } from "@/lib/adress";
import { Jamfor } from "./Jamfor";
import { Rontgen } from "./Rontgen";

/* Verktygen läser vilken sko de ska visa ur adressen. Tills den är läst visas den första. */
interface Rontgendel { skor: Sko[]; children: ReactNode }
const Rontga = ({ skor, children }: Rontgendel) => <Rontgen skor={skor} start={useAdress().get("sko") ?? undefined}>{children}</Rontgen>;
export const RontgenUrAdressen = (p: Rontgendel) => <UrAdressen><Rontga {...p} /></UrAdressen>;

function Lagg({ skor }: { skor: Sko[] }) {
  const p = useAdress();
  return <Jamfor skor={skor} a={p.get("a") ?? undefined} b={p.get("b") ?? undefined} />;
}
export const JamforUrAdressen = (p: { skor: Sko[] }) => <UrAdressen><Lagg {...p} /></UrAdressen>;
