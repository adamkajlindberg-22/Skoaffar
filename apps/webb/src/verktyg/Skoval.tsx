"use client";

import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { Skobild } from "@/komponenter/Skobild";
import type { Skorna } from "@/lib/katalog";
import { piltangent } from "@/lib/rorelse";
import { Valjsko } from "./Valjsko";
import css from "./Skoval.module.css";

/** Ryms alla på raden visas alla. Annars står de första där, och resten finns bakom knappen. */
const RYMS = 24, FORST = 11;

interface Props extends Skorna { vald: string | null; valj: (handle: string) => void; etikett: string }

/** Raden där man väljer vilken sko verktyget ska visa. */
export function Skoval({ skor, vald, valj, etikett, ...resten }: Props) {
  const t = useTranslations("skoval");
  const [oppen, oppna] = useState(false);
  const stang = useCallback(() => oppna(false), []);
  const allaRyms = resten.hela && skor.length <= RYMS;
  const forsta = skor.slice(0, FORST);
  const valdSko = skor.find((s) => s.handle === vald);
  const rad = allaRyms ? skor : valdSko && !forsta.includes(valdSko) ? [valdSko, ...forsta.slice(0, -1)] : forsta;
  return (
    <div className={css.val}>
      <div className={css.rad} role="radiogroup" aria-label={etikett} onKeyDown={piltangent}>
        {rad.map((s, i) => (
          <button key={s.handle} type="button" role="radio" aria-checked={s.handle === vald} tabIndex={s.handle === vald || (!vald && i === 0) ? 0 : -1} onClick={() => valj(s.handle)}>
            <span className={css.bild}><Skobild bilder={s.bilder} ruta={1} alt="" sizes="120px" quality={86} /></span>
            <span className={css.namn}>{s.namn}</span>
          </button>
        ))}
      </div>
      {!allaRyms && (
        <>
          <button type="button" className="textknapp" aria-haspopup="dialog" onClick={() => oppna(true)}>{resten.hela ? t("blandAlla", { antal: skor.length }) : t("alla")}</button>
          <Valjsko {...resten} skor={skor} oppen={oppen} stang={stang} rubrik={etikett} vald={vald} valj={valj} />
        </>
      )}
    </div>
  );
}
