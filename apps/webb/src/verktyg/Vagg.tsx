"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, type CSSProperties } from "react";
import { Ogla } from "@/komponenter/Snore";
import type { Hyllsko } from "@/lib/kund";
import css from "./Vagg.module.css";

/* Hyllplanen i fotot, i procent av bilden. Se bildverkstad/LÄSMIG.md. */
const golv = [31.6, 60.6, 89.4];
const kolumn = [34, 53.5, 72.5];
/** De första tre skorna får varsitt plan. Sedan fylls planen på. */
const ordning: [plan: number, kol: number][] = [[0, 0], [1, 1], [2, 0], [0, 1], [2, 1], [1, 0], [0, 2], [2, 2], [1, 2]];
const mattFor = { lag: { b: 19.6, fot: 20 }, hog: { b: 14.6, fot: 8.4 }, ballerina: { b: 17.2, fot: 17.4 } };
/** Skor utan foto står i sin kartong, så att platsen aldrig gapar tom. */
const kartong = { b: 16.5, fot: 17.4 };

/** Hyllan i väggen, fotograferad. Skorna är friställda foton som står på hyllplanen med egen skugga. */
export function Vagg({ skor, vald, valj }: { skor: Hyllsko[]; vald: string | null; valj: (id: string) => void }) {
  const t = useTranslations("hyllan");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    /* Stående skärm visar en del av väggen. Börja där skorna står. */
    const el = ref.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (el.firstElementChild!.clientWidth * (kolumn[0]! + kolumn[1]!)) / 200 - el.clientWidth / 2;
  }, []);
  const vaggar = Array.from({ length: Math.max(1, Math.ceil(skor.length / 9)) }, (_, i) => skor.slice(i * 9, i * 9 + 9));
  return (
    <div ref={ref} className={css.rulla} role="group" aria-label={t("hylla", { antal: skor.length })} tabIndex={-1}>
      {vaggar.map((del, n) => (
        <div key={n} className={css.vagg}>
          <Image src="/bilder/hyllan.webp" alt="" fill sizes="(max-aspect-ratio: 1/1) 125vh, 100vw" quality={86} preload={n === 0} />
          {del.map((s, i) => {
            const [plan, kol] = ordning[i]!;
            const m = !s.bild ? kartong : s.form ? mattFor[s.form] : null;
            return (
              <button key={s.id} type="button" className={css.sko} data-form={s.bild ? s.form ?? "foto" : "kartong"} aria-pressed={s.id === vald} onClick={() => valj(s.id)} style={{ left: `${kolumn[kol]}%`, top: `${golv[plan]}%`, "--b": `${m?.b ?? 9}cqw`, "--fot": `${m?.fot ?? 0}%` } as CSSProperties}>
                {!s.bild ? <Image src="/bilder/kartong-fri.webp" alt="" width={1736} height={935} sizes="(max-aspect-ratio: 1/1) 24vh, 17vw" quality={86} className={css.fri} /> : (s.bild.startsWith("data:")
                  /* eslint-disable-next-line @next/next/no-img-element -- fotot finns bara i den här webbläsaren */
                  ? <img src={s.bild} alt="" className={css.foto} />
                  : <Image src={s.bild} alt="" width={s.form === "hog" ? 1488 : s.form === "ballerina" ? 1364 : 1736} height={s.form === "hog" ? 1036 : s.form === "ballerina" ? 643 : 700} sizes="(max-aspect-ratio: 1/1) 26vh, 20vw" quality={86} className={s.form ? css.fri : css.foto} />)}
                <span className={css.namn}>{s.namn}<Ogla synlig={s.id === vald} /></span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
