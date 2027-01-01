"use client";

import { ovanform, ovanformer, ovanifran, type Ovanform } from "@kardua/design";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useId } from "react";
import { skrivTal } from "@/lib/form";
import css from "./Uppifran.module.css";

interface Props {
  /** Fotens längd i mm. */
  fot: number;
  /** Skons innermått i mm. */
  sko: number;
  storlek: number;
  /** Sorten, så att en pumps har spets och en sandal är öppen. */
  form?: Ovanform;
  /** En andra sko i samma skala, för jämförelsen. */
  andra?: { sko: number; form: Ovanform };
  matt?: boolean;
  sizes?: string;
}

const BREDD = 350;
/** Fotens längd i röntgenbilden, i mm. */
const FOTLANGD = 267;
const HAL = 20; // mm från bildens kant till hälen
const MITT = 70;

const bild = (form: Ovanform) => `/bilder/ovan-${form === "sneaker" ? "sko" : form}.webp`;

/** Foten i skon, sedd uppifrån. Bilderna är måttsatta: hela bredden är 350 mm. Se bildverkstad/bilder.py. */
export function Uppifran({ fot, sko, storlek, form = ovanform(""), andra, matt = true, sizes = "(min-width: 900px) 55vw, 100vw" }: Props) {
  const t = useTranslations("passning");
  const sprak = useLocale();
  const id = useId();
  const luft = Math.round(sko - fot);
  const tan = HAL + 3 + fot;
  const front = HAL + sko;
  const plats = (x: number, skala: number) => ({ transformOrigin: `${(x / BREDD) * 100}% 50%`, transform: `scale(${skala})` });
  return (
    <div className={css.vy} role="img" aria-labelledby={id}>
      <span id={id} className="dold">{t("bild", { storlek: skrivTal(storlek, sprak) })}</span>
      <div className={css.lager} style={plats(HAL, sko / ovanifran.skolangd)}>
        <Image src={bild(form)} alt="" fill sizes={sizes} quality={86} draggable={false} />
      </div>
      <div className={css.lager} style={plats(HAL + 3, fot / FOTLANGD)}>
        <Image src="/bilder/ovan-fot.webp" alt="" fill sizes={sizes} quality={86} draggable={false} />
      </div>
      <svg className={css.ritning} viewBox={`0 0 ${BREDD} 140`} aria-hidden="true">
        {andra && (
          <g className={css.andra} style={{ transform: `translate(${HAL}px, ${MITT}px) scale(${andra.sko / ovanifran.skolangd})` }}>
            <path d={ovanformer[andra.form]} vectorEffect="non-scaling-stroke" />
          </g>
        )}
        {matt && (
          <g className={css.matt}>
            <g className={css.luft} style={{ transform: `translateX(${Math.min(tan, front)}px)` }}><path d="M0 116 V134" vectorEffect="non-scaling-stroke" /></g>
            <g className={css.luft} style={{ transform: `translateX(${Math.max(tan, front)}px)` }}><path d="M0 116 V134" vectorEffect="non-scaling-stroke" /></g>
            <text className={css.luft} style={{ transform: `translateX(${Math.min(tan, front) - 4}px)` }} y="130" textAnchor="end">{String(luft).replace("-", "−")} mm</text>
          </g>
        )}
      </svg>
    </div>
  );
}
