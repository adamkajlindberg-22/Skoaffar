"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Slinga } from "@/komponenter/Slinga";
import { spelaSteg, type Golv } from "@/lib/steg";
import css from "./Provning.module.css";

const golv: Golv[] = ["kullersten", "sno", "tra"];

/**
 * Scen 6. Samma sko på tre golv, filmad i gång. Filmen klipper själv från golv till golv tills någon väljer ett.
 * Ljudet kommer från filmen och är av tills man ber om det.
 */
export function Provning({ bilder }: { bilder: Record<Golv, ReactNode> }) {
  const t = useTranslations("start.provning");
  const [pa, satt] = useState<Golv>("kullersten");
  const [syns, sattSyns] = useState<Golv>("kullersten");
  const [rundtur, sattRundtur] = useState(true);
  const [gar, sattGar] = useState(false);
  const flikar = useRef<HTMLDivElement>(null);

  const nasta = golv[(golv.indexOf(pa) + 1) % golv.length]!;
  const valj = (g: Golv) => { sattRundtur(false); satt(g); sattSyns(g); };

  const piltangent = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (golv.indexOf(pa) + d + golv.length) % golv.length;
    valj(golv[n]!);
    (flikar.current?.children[n] as HTMLElement | undefined)?.focus();
  };
  const lyssna = async () => {
    /* Utan rörelse finns ingen film. Då görs ljudet av fyra steg i webbläsaren. */
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return void spelaSteg(pa).catch(() => 0);
    sattGar((g) => !g);
  };

  return (
    <section className={css.scen}>
      {golv.map((g) => (
        <div key={g} id={`golv-${g}`} role="tabpanel" aria-labelledby={`flik-${g}`} className={css.golv} data-vald={g === syns || undefined} data-klipp={rundtur || undefined} aria-hidden={g !== pa}>
          <Slinga namn={`steg-${g}`} mobil bild={bilder[g]} aktiv={g === pa} forbered={rundtur && g === nasta} ljud={gar} onSlut={rundtur ? () => satt(nasta) : undefined} onRullar={() => { if (g === pa) sattSyns(g); }} />
        </div>
      ))}
      <div className={css.text}>
        <h2 className="rubrik">{t("rubrik")}</h2>
        <p className="ingress">{t("text")}</p>
        <div className={css.reglage}>
          <div ref={flikar} role="tablist" aria-label={t("rubrik")} className={css.flikar} onKeyDown={piltangent}>
            {golv.map((g) => <button key={g} type="button" role="tab" id={`flik-${g}`} aria-selected={g === pa} aria-controls={`golv-${g}`} tabIndex={g === pa ? 0 : -1} onClick={() => valj(g)}>{t(g)}</button>)}
          </div>
          <div className={css.knappar}>
            <button type="button" className="knapp" onClick={lyssna} aria-pressed={gar}>{t(gar ? "tyst" : "lyssna")}</button>
            <Link href="/studion" className={`textknapp ${css.lank}`}>{t("knapp")}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
