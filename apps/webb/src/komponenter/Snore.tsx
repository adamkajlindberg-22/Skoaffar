"use client";

import { ledsnore, rosett, siffrering } from "@kardua/design";
import { useEffect, useRef } from "react";
import css from "./Snore.module.css";

/** Snöret som slår en ögla runt den valda siffran. */
export function Ogla({ synlig }: { synlig: boolean }) {
  return (
    <svg className={css.ogla} data-synlig={synlig || undefined} viewBox={siffrering.viewBox} preserveAspectRatio="none" aria-hidden="true">
      <path d={siffrering.d} pathLength={1} />
    </svg>
  );
}

/** Snöret träs medan något hämtas. */
export function Tradning({ text }: { text: string }) {
  return (
    <p className={css.tradning} role="status">
      <svg viewBox="-20 0 580 90" aria-hidden="true"><path d={ledsnore} pathLength={1} /></svg>
      <span>{text}</span>
    </p>
  );
}

/** Rosetten knyts när den kommer in i bild, eller direkt när en beställning är klar. */
export function Rosett({ direkt = false, className }: { direkt?: boolean; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || direkt) return;
    const o = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      el.dataset.knyt = "";
      o.disconnect();
    }, { threshold: 0.6 });
    o.observe(el);
    return () => o.disconnect();
  }, [direkt]);
  const [oglor, andar] = rosett.d.split(" M");
  return (
    <svg ref={ref} className={`${css.rosett} ${className ?? ""}`} data-knyt={direkt ? "" : undefined} viewBox={rosett.viewBox} aria-hidden="true">
      <path d={oglor} pathLength={1} />
      <path d={`M${andar}`} pathLength={1} />
    </svg>
  );
}
