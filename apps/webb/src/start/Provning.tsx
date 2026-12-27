"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { spelaSteg, type Golv } from "@/lib/steg";
import css from "./Provning.module.css";

const golv: Golv[] = ["kullersten", "sno", "tra"];

/** Scen 6. Samma sko på tre golv, med ljudet av steget. */
export function Provning({ bilder }: { bilder: Record<Golv, ReactNode> }) {
  const t = useTranslations("start.provning");
  const [pa, satt] = useState<Golv>("kullersten");
  const [gar, sattGar] = useState(false);
  const flikar = useRef<HTMLDivElement>(null);

  const piltangent = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (golv.indexOf(pa) + d + golv.length) % golv.length;
    satt(golv[n]!);
    (flikar.current?.children[n] as HTMLElement | undefined)?.focus();
  };
  const lyssna = async () => {
    if (gar) return;
    sattGar(true);
    const tid = await spelaSteg(pa).catch(() => 0);
    setTimeout(() => sattGar(false), tid);
  };

  return (
    <section className={css.scen}>
      {golv.map((g) => (
        <div key={g} id={`golv-${g}`} role="tabpanel" aria-labelledby={`flik-${g}`} className={css.golv} data-vald={g === pa || undefined} aria-hidden={g !== pa} data-gar={(gar && g === pa) || undefined}>{bilder[g]}</div>
      ))}
      <div className={css.text}>
        <h2 className="rubrik">{t("rubrik")}</h2>
        <p className="ingress">{t("text")}</p>
        <div className={css.reglage}>
          <div ref={flikar} role="tablist" aria-label={t("rubrik")} className={css.flikar} onKeyDown={piltangent}>
            {golv.map((g) => <button key={g} type="button" role="tab" id={`flik-${g}`} aria-selected={g === pa} aria-controls={`golv-${g}`} tabIndex={g === pa ? 0 : -1} onClick={() => satt(g)}>{t(g)}</button>)}
          </div>
          <div className={css.knappar}>
            <button type="button" className="knapp" onClick={lyssna} aria-disabled={gar}>{t("lyssna")}</button>
            <Link href="/studion" className={`textknapp ${css.lank}`}>{t("knapp")}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
