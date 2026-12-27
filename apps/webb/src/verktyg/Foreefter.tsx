"use client";

import { useTranslations } from "next-intl";
import { useRef, type CSSProperties, type PointerEvent } from "react";
import css from "./Foreefter.module.css";

/** Fotot före och efter, med snöret som gräns. Dra i snöret, eller använd piltangenterna. */
export function Foreefter({ fore, efter, alt }: { fore: string; efter: string; alt: string }) {
  const t = useTranslations("studion");
  const ruta = useRef<HTMLDivElement>(null);
  const reglage = useRef<HTMLInputElement>(null);
  const satt = (n: number) => {
    const p = Math.max(0, Math.min(100, n));
    ruta.current?.style.setProperty("--grans", `${p}%`);
    if (reglage.current) reglage.current.value = String(p);
  };
  const folj = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    satt(((e.clientX - r.left) / r.width) * 100);
  };
  /* eslint-disable @next/next/no-img-element -- bilderna finns bara i den här webbläsaren */
  return (
    <div ref={ruta} className={css.ruta} style={{ "--grans": "12%" } as CSSProperties} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); folj(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) folj(e); }}>
      <img src={efter} alt={alt} draggable={false} />
      <img src={fore} alt="" className={css.fore} draggable={false} />
      <span className={css.snore} aria-hidden="true"><i /></span>
      <input ref={reglage} type="range" min={0} max={100} defaultValue={12} aria-label={t("reglage")} onChange={(e) => satt(Number(e.target.value))} />
    </div>
  );
}
