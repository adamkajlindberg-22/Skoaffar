"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Film, type Filmkarta } from "@/komponenter/Film";
import css from "./Isar.module.css";

export interface Skodel { nyckel: string; namn: string; material: string }

/** Var delarna sitter i stillbilden, om filmen inte har hämtats. */
const reserv: Record<string, { bred: [number, number]; hog: [number, number] }> = {
  snoren: { bred: [52, 21], hog: [52, 24] },
  ovandel: { bred: [56, 42], hog: [56, 41] },
  innersula: { bred: [57, 62], hog: [56, 58] },
  yttersula: { bred: [57, 79], hog: [56, 73] },
};

/** Scen 3. Skon lyfts isär lager för lager medan man skrollar. */
export function Isar({ stilla, rubrik, alt, delar }: { stilla: ReactNode; rubrik: string; alt: string; delar: Skodel[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [lagen, satt] = useState<{ x: number; y: number }[]>([]);

  useEffect(() => {
    const yta = ref.current;
    const film = yta?.closest("section");
    if (!yta || !film) return;
    let karta: Filmkarta | null = null;
    let format: "bred" | "hog" = "bred";
    const rakna = () => {
      const { width, height } = yta.getBoundingClientRect();
      if (!width) return;
      format = width / height <= 1 ? "hog" : "bred";
      const bild = karta?.[format] ?? (format === "hog" ? { b: 900, h: 1600 } : { b: 1500, h: 1000 });
      const s = Math.max(width / bild.b, height / bild.h);
      satt(delar.map(({ nyckel }) => {
        const [x, y] = (karta?.delar?.[nyckel] ?? karta?.delar?.[nyckel === "innersula" ? "foder" : nyckel] ?? reserv[nyckel] ?? reserv.ovandel)![format];
        return { x: ((x / 100) * bild.b * s - (bild.b * s - width) / 2) / width * 100, y: ((y / 100) * bild.h * s - (bild.h * s - height) / 2) / height * 100 };
      }));
    };
    const f = (e: Event) => { karta = (e as CustomEvent<{ karta: Filmkarta }>).detail.karta; rakna(); };
    film.addEventListener("kardua:film", f);
    const ro = new ResizeObserver(rakna);
    ro.observe(yta);
    return () => { film.removeEventListener("kardua:film", f); ro.disconnect(); };
  }, [delar]);

  return (
    <Film
      namn="isar"
      langd={2.4}
      start={0.06}
      slut={0.78}
      className={css.isar}
      stilla={stilla}
      fast={
        <div ref={ref} className={css.fast}>
          <h2 className={`rubrik ${css.rubrik}`}>{rubrik}</h2>
          <p className="dold">{alt}</p>
          <dl className={css.delar}>
            {delar.map((d, i) => (
              <div key={d.nyckel} className={css.del} style={{ "--x": `${lagen[i]?.x ?? 60}%`, "--y": `${lagen[i]?.y ?? 20 + i * 20}%`, "--fran": 0.44 + i * 0.09 } as React.CSSProperties}>
                <dt>{d.namn}</dt>
                <dd>{d.material}</dd>
              </div>
            ))}
          </dl>
        </div>
      }
    />
  );
}
