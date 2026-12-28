"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, type CSSProperties } from "react";
import { Ogla } from "@/komponenter/Snore";
import { friFor, friMatt, KARTONG } from "@/lib/frimatt";
import type { Hyllsko } from "@/lib/kund";
import css from "./Vagg.module.css";

/* Hyllplanen i fotot, i procent av bilden. Kameran står i höjd med det översta, så där syns bara framkanten. På de andra står skorna mitt på planet. */
const golv = [32.9, 62.6, 92.1];
/** Från golvet ner till namnet på framkanten, i procent av bildens bredd. */
const namn = [0.5, 0.75, 1.15];
const kolumn = [34, 53.5, 72.5];
/** De första tre skorna får varsitt plan. Sedan fylls planen på. */
const ordning: [plan: number, kol: number][] = [[0, 0], [1, 1], [2, 0], [0, 1], [2, 1], [1, 0], [0, 2], [2, 2], [1, 2]];
const breddFor = { lag: 19.6, hog: 14.6, ballerina: 17.2, hel: 18.6, skaft: 14, kartong: 16.5 };

/** Hyllan i väggen, fotograferad. Skorna är friställda foton som står på hyllplanen med egen skugga. */
export function Vagg({ skor, vald, valj }: { skor: Hyllsko[]; vald: string | null; valj: (id: string) => void }) {
  const t = useTranslations("hyllan");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    /* Stående skärm visar en del av väggen. Börja där skorna står. */
    const el = ref.current;
    if (el && el.scrollWidth > el.clientWidth && el.scrollLeft === 0 && !el.matches(":active")) el.scrollLeft = (el.firstElementChild!.clientWidth * (kolumn[0]! + kolumn[1]!)) / 200 - el.clientWidth / 2;
  }, []);
  const vaggar = Array.from({ length: Math.max(1, Math.ceil(skor.length / 9)) }, (_, i) => skor.slice(i * 9, i * 9 + 9));
  return (
    <div ref={ref} className={css.rulla} role="group" aria-label={t("hylla", { antal: skor.length })} tabIndex={-1}>
      {vaggar.map((del, n) => (
        <div key={n} className={css.vagg}>
          <Image src="/bilder/hyllan.webp" alt="" fill sizes="(max-aspect-ratio: 1/1) 125vh, 100vw" quality={86} preload={n === 0} />
          {del.map((s, i) => {
            const [plan, kol] = ordning[i]!;
            const sort = friFor(s);
            const m = sort && friMatt(sort);
            return (
              <button key={s.id} type="button" className={css.sko} data-form={sort ?? "foto"} aria-pressed={s.id === vald} onClick={() => valj(s.id)} style={{ left: `${kolumn[kol]}%`, top: `${golv[plan]}%`, "--b": `${sort ? breddFor[sort] : 9}cqw`, "--fot": `${m?.fot ?? 0}%`, "--namn": `${namn[plan]}cqw` } as CSSProperties}>
                {m ? <Image src={s.bild ?? KARTONG} alt="" width={m.bredd} height={m.hojd} sizes="(max-aspect-ratio: 1/1) 26vh, 20vw" quality={86} className={css.fri} />
                  : s.bild!.startsWith("data:")
                    /* eslint-disable-next-line @next/next/no-img-element -- fotot finns bara i den här webbläsaren */
                    ? <img src={s.bild!} alt="" className={css.foto} />
                    : <Image src={s.bild!} alt="" width={800} height={1000} sizes="(max-aspect-ratio: 1/1) 26vh, 20vw" quality={86} className={css.foto} />}
                <span className={css.namn}><span>{s.namn}</span><Ogla synlig={s.id === vald} /></span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
