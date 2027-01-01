"use client";

import { useState } from "react";
import { Foto } from "@/komponenter/Foto";
import { Vitfoto } from "@/komponenter/Skobild";
import { HYLLFOTO, type Helfoto as Bilden } from "@/lib/hylla";
import { fokusera } from "@/lib/vitbild";

/** Ett stort foto av en sko på hyllan, med hela skon i bild. Har leverantören tagit bort fotot visas hyllan i stället. ruta är rutans bredd delat med höjden, ungefär. */
export function Helfoto({ foto, ruta, sizes }: { foto: Bilden; ruta: number; sizes: string }) {
  const [borta, sattBorta] = useState<string | null>(null);
  const f: Bilden = foto.src === borta ? { src: HYLLFOTO } : foto;
  const delat = { src: f.src, alt: "", sizes, quality: 86, unoptimized: f.src.startsWith("data:"), onError: () => sattBorta(f.src) };
  if (f.fri) return <Foto {...delat} fill style={{ objectFit: "contain", objectPosition: "50% 50%", padding: "7%" }} />;
  return <Vitfoto {...delat} vitt={f.vitt} ruta={ruta} style={f.motiv && { objectPosition: fokusera(f.motiv, ruta) }} />;
}
