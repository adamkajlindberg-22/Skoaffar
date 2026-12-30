"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, type CSSProperties } from "react";
import { Ogla } from "@/komponenter/Snore";
import { friMatt, vittbredd } from "@/lib/frimatt";
import type { Hyllsko } from "@/lib/kund";
import { Hyllbild, useHyllbild } from "./Hyllbild";
import css from "./Vagg.module.css";

/* Hyllplanen i fotot, i procent av bilden. Kameran står i höjd med det översta, så där syns bara framkanten. På de andra står skorna mitt på planet. */
const golv = [32.9, 62.6, 92.1];
/** Från golvet ner till namnet på framkanten, i procent av bildens bredd. */
const namn = [0.5, 0.75, 1.15];
const kolumn = [34, 53.5, 72.5];
/** De första tre skorna får varsitt plan. Sedan fylls planen på. */
const ordning: [plan: number, kol: number][] = [[0, 0], [1, 1], [2, 0], [0, 1], [2, 1], [1, 0], [0, 2], [2, 2], [1, 2]];
const breddFor = { lag: 19.6, hog: 14.6, ballerina: 17.2, hel: 18.6, skaft: 14, kartong: 16.5, tavla: 9 };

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
          {del.map((s, i) => <Plats key={s.id} sko={s} vald={s.id === vald} valj={valj} plats={ordning[i]!} />)}
        </div>
      ))}
    </div>
  );
}

function Plats({ sko, vald, valj, plats: [plan, kol] }: { sko: Hyllsko; vald: boolean; valj: (id: string) => void; plats: [plan: number, kol: number] }) {
  const bild = useHyllbild(sko);
  const bredd = bild.sort === "vitt" ? vittbredd(sko.vitt!, 17.5, 11) : breddFor[bild.sort];
  const fot = bild.sort === "vitt" || bild.sort === "tavla" ? 0 : friMatt(bild.sort).fot;
  return (
    <button type="button" className={css.sko} data-form={bild.sort} aria-pressed={vald} onClick={() => valj(sko.id)} style={{ left: `${kolumn[kol]}%`, top: `${golv[plan]}%`, "--b": `${bredd}cqw`, "--fot": `${fot}%`, "--namn": `${namn[plan]}cqw` } as CSSProperties}>
      <Hyllbild {...bild} sizes="(max-aspect-ratio: 1/1) 26vh, 20vw" />
      <span className={css.namn}><span>{sko.namn}</span><Ogla synlig={vald} /></span>
    </button>
  );
}
