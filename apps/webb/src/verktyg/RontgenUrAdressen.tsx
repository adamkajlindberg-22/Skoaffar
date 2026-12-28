"use client";

import type { Sko } from "@kardua/shopify";
import type { ReactNode } from "react";
import { UrAdressen, useAdress } from "@/lib/adress";
import { Rontgen } from "./Rontgen";

/* Verktyget läser vilken sko det ska visa ur adressen. Tills den är läst visas den första. */
interface Del { skor: Sko[]; children: ReactNode }
const Rontga = ({ skor, children }: Del) => <Rontgen skor={skor} start={useAdress().get("sko") ?? undefined}>{children}</Rontgen>;
export const RontgenUrAdressen = (p: Del) => <UrAdressen><Rontga {...p} /></UrAdressen>;
