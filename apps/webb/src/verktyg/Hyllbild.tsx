"use client";

import Image from "next/image";
import { useState } from "react";
import { friMatt, hyllsort, KARTONG, vittform, type Hyllsort } from "@/lib/frimatt";
import type { Hyllsko } from "@/lib/kund";
import { stallVit } from "@/lib/vitbild";
import css from "./Hyllbild.module.css";

type Bild = Pick<Hyllsko, "bild" | "form" | "vitt">;

/** Bilden av en sko på hyllan. Har leverantören tagit bort den står skon i sin kartong. */
export function useHyllbild(s: Bild): { sort: Hyllsort; fil: string; vitt: Hyllsko["vitt"]; fel: () => void } {
  const [borta, sattBorta] = useState<string | null>(null);
  const finns = s.bild !== null && s.bild !== borta;
  return { sort: finns ? hyllsort(s) : "kartong", fil: finns ? s.bild! : KARTONG, vitt: s.vitt, fel: () => sattBorta(s.bild) };
}

/** Skon själv, utan text. Bredden bestäms av platsen den står på. */
export function Hyllbild({ sort, fil, vitt, fel, sizes }: ReturnType<typeof useHyllbild> & { sizes: string }) {
  if (sort === "vitt" && vitt) return <span className={css.vitt} style={{ aspectRatio: vittform(vitt) }}><Image src={fil} alt="" fill sizes={sizes} quality={86} onError={fel} style={stallVit(vitt, vittform(vitt), { bredd: 0.97, hojd: 0.97, golv: 0.985 }).style} /></span>;
  if (sort === "tavla" || sort === "vitt") {
    return fil.startsWith("data:")
      /* eslint-disable-next-line @next/next/no-img-element -- fotot finns bara i den här webbläsaren */
      ? <img src={fil} alt="" className={css.tavla} onError={fel} />
      : <Image src={fil} alt="" width={800} height={1000} sizes={sizes} quality={86} className={css.tavla} onError={fel} />;
  }
  return <Image src={fil} alt="" width={friMatt(sort).bredd} height={friMatt(sort).hojd} sizes={sizes} quality={86} className={css.fri} onError={sort === "kartong" ? undefined : fel} />;
}
