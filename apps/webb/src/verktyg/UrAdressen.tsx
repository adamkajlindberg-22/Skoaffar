"use client";

import type { Sko } from "@kardua/shopify";
import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Jamfor } from "./Jamfor";
import { Rontgen } from "./Rontgen";

/* Verktygen läser vilken sko de ska visa ur adressen. Tills den är läst visas den första. */
interface Rontgendel { skor: Sko[]; children: ReactNode }
function Rontga({ skor, children }: Rontgendel) {
  const sko = useSearchParams().get("sko") ?? undefined;
  return <Rontgen skor={skor} start={sko}>{children}</Rontgen>;
}
export const RontgenUrAdressen = ({ skor, children }: Rontgendel) => <Suspense fallback={<Rontgen skor={skor}>{children}</Rontgen>}><Rontga skor={skor}>{children}</Rontga></Suspense>;

function Lagg({ skor }: { skor: Sko[] }) {
  const p = useSearchParams();
  return <Jamfor skor={skor} a={p.get("a") ?? undefined} b={p.get("b") ?? undefined} />;
}
export const JamforUrAdressen = ({ skor }: { skor: Sko[] }) => <Suspense fallback={<Jamfor skor={skor} />}><Lagg skor={skor} /></Suspense>;
