"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import css from "./Matband.module.css";

const BREDD = 350;
/** Hälen i bilden, och fotens längd i den. Se bildverkstad/bilder.py. */
const HAL = 23;
const FOTLANGD = 267;

/** Foten med hälen mot väggen och snöret som måttband. Bilden är måttsatt, så snöret är lika långt som måttet. */
export function Matband({ langd, sida, text }: { langd: number; sida: "vanster" | "hoger"; text: string }) {
  const skala = langd / FOTLANGD;
  return (
    <div className={css.vy} role="img" aria-label={text} style={{ "--langd": langd } as CSSProperties}>
      <div className={css.fot} style={{ transformOrigin: `${(HAL / BREDD) * 100}% 50%`, transform: `scale(${skala}, ${sida === "vanster" ? -skala : skala})` }}>
        <Image src="/bilder/ovan-fot.webp" alt="" fill sizes="(min-width: 900px) 55vw, 100vw" quality={86} preload />
      </div>
      <svg viewBox={`0 0 ${BREDD} 160`} aria-hidden="true">
        <path className={css.vagg} d={`M${HAL} 4 V156`} vectorEffect="non-scaling-stroke" />
        <g className={css.tan} style={{ transform: `translateX(${HAL + langd}px)` }}><path d="M0 30 V148" vectorEffect="non-scaling-stroke" /></g>
        <path className={css.band} d={`M${HAL} 138 H${HAL + langd}`} style={{ d: `path("M${HAL} 138 H${HAL + langd}")` } as CSSProperties} />
        <g className={css.streck}>{Array.from({ length: 34 }, (_, i) => i * 10).filter((x) => x <= langd).map((x) => <path key={x} d={`M${HAL + x} ${x % 50 ? 136 : 134.6} V${x % 50 ? 140 : 141.4}`} />)}</g>
        <g style={{ transform: `translateX(${HAL + langd}px)` }} className={css.tan}><path className={css.ande} d="M0 138 C 12 138 18 146 10 149 C 3 151 2 142 11 140 C 20 138 27 131 30 121" /></g>
      </svg>
    </div>
  );
}
