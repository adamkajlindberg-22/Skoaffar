"use client";

import { ovanifran } from "@kardua/design";
import { useTranslations } from "next-intl";
import { useId } from "react";
import css from "./Uppifran.module.css";

interface Props {
  /** Fotens längd i mm. */
  fot: number;
  /** Skons innermått i mm. */
  sko: number;
  storlek: number;
  /** En andra sko i samma skala, för jämförelsen. */
  andra?: number;
  matt?: boolean;
}

const HAL = 20; // mm från bildens kant till hälen
const MITT = 70;

/** Foten i skon, sedd uppifrån. Bilderna är måttsatta: 1 enhet i ritningen är 1 mm. */
export function Uppifran({ fot, sko, storlek, andra, matt = true }: Props) {
  const t = useTranslations("passning");
  const id = useId();
  const luft = Math.round(sko - fot);
  const tan = HAL + 3 + fot;
  const front = HAL + sko;
  return (
    <svg className={css.vy} viewBox="0 0 350 140" role="img" aria-labelledby={id}>
      <title id={id}>{t("bild", { storlek: String(storlek).replace(".", ",") })}</title>
      <g className={css.sko} style={{ transform: `translate(${HAL}px, ${MITT}px) scale(${sko / ovanifran.skolangd})` }}>
        <path className={css.yttre} d={ovanifran.yttre} />
        <path className={css.inre} d={ovanifran.inre} />
        <image href="/bilder/ovan-sko.webp" x={-HAL} y={-MITT} width="350" height="140" preserveAspectRatio="none" />
      </g>
      {andra !== undefined && (
        <g className={css.andra} style={{ transform: `translate(${HAL}px, ${MITT}px) scale(${andra / ovanifran.skolangd})` }}>
          <path d={ovanifran.yttre} vectorEffect="non-scaling-stroke" />
        </g>
      )}
      <g className={css.fot} style={{ transform: `translate(${HAL + 3}px, ${MITT}px) scale(${fot / 267})` }}>
        <path d={ovanifran.fot} transform="translate(0 1) scale(1.0075 .955)" />
        <image href="/bilder/ovan-fot.webp" x={-HAL - 3} y={-MITT} width="350" height="140" preserveAspectRatio="none" />
      </g>
      {matt && (
        <g className={css.matt}>
          <g className={css.luft} style={{ transform: `translateX(${Math.min(tan, front)}px)` }}><path d="M0 116 V134" vectorEffect="non-scaling-stroke" /></g>
          <g className={css.luft} style={{ transform: `translateX(${Math.max(tan, front)}px)` }}><path d="M0 116 V134" vectorEffect="non-scaling-stroke" /></g>
          <text className={css.luft} style={{ transform: `translateX(${Math.min(tan, front) - 4}px)` }} y="130" textAnchor="end">{luft} mm</text>
        </g>
      )}
    </svg>
  );
}
