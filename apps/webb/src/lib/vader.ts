"use client";

import { sammanfatta, type Dagslage, type Timme } from "@kardua/passform";
import { useEffect, useState } from "react";
import type { Stad } from "./stader";

export type Vaderlada = { lage: "tomt" | "hamtar" | "fel" } | { lage: "klart"; dag: string; timmar: Timme[]; dagen: Dagslage };

export function useVader(stad: Stad | null): Vaderlada {
  const [svar, satt] = useState<{ stad: Stad; data: Vaderlada } | null>(null);
  useEffect(() => {
    if (!stad) return;
    const a = new AbortController();
    fetch(`/api/vader?stad=${stad}`, { signal: a.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const { dag, timmar } = (await r.json()) as { dag: string; timmar: Timme[] };
        const dagen = sammanfatta(timmar);
        satt({ stad, data: dagen ? { lage: "klart", dag, timmar, dagen } : { lage: "fel" } });
      })
      .catch((e: unknown) => { if ((e as Error).name !== "AbortError") satt({ stad, data: { lage: "fel" } }); });
    return () => a.abort();
  }, [stad]);
  if (!stad) return { lage: "tomt" };
  return svar?.stad === stad ? svar.data : { lage: "hamtar" };
}

/** Dagen i skissen: fyra grader på morgonen och regn från tolv. */
export const exempeldag: Timme[] = [
  { tim: 8, grad: 4, mm: 0 }, { tim: 10, grad: 4, mm: 0 }, { tim: 12, grad: 3, mm: 1.1 }, { tim: 14, grad: 3, mm: 1.8 }, { tim: 16, grad: 2, mm: 1.5 }, { tim: 18, grad: 1, mm: 0.45 },
];
