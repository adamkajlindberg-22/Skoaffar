"use client";

import { snorningar, type Snorningsnamn } from "@kardua/passform";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { useAdress } from "@/lib/adress";
import { piltangent } from "@/lib/rorelse";
import { Snorduk, type Visning } from "./Snorduk";
import delat from "./Verktyg.module.css";
import css from "./Snorning.module.css";

const ordning: Snorningsnamn[] = ["halen", "vrist", "rak", "framfot", "stortan", "vanlig"];
const arSnorning = (s: string | null): s is Snorningsnamn => !!s && s in snorningar;
/** Stegen i beskrivningen. Efter dragen kommer öglorna, om de finns, och knuten. */
const antalSteg = (n: Snorningsnamn) => snorningar[n].steg.length + (snorningar[n].oglor ? 1 : 0) + 1;

/** Snörningen. Säg var skon känns fel, så dras snöret om på fotot, ett steg i taget. */
export function Snorning() {
  const t = useTranslations("snorningen");
  const fran = useAdress().get("var");
  const [namn, sattNamn] = useState<Snorningsnamn>(arSnorning(fran) ? fran : "halen");
  const alla = antalSteg(namn);
  const [visning, sattVisning] = useState<Visning>({ fran: 0, till: alla, gang: 0 });
  const [nu, sattNu] = useState(0);
  /* Snöret väntar på skon. Annars hänger det i luften tills fotot har kommit. */
  const [skon, sattSkon] = useState(false);
  const visa = (f: number, till: number) => sattVisning((v) => ({ fran: f, till, gang: v.gang + 1 }));
  const valj = (n: Snorningsnamn) => { sattNamn(n); sattNu(0); visa(0, antalSteg(n)); };
  const steg = Array.from({ length: alla }, (_, i) => i);
  return (
    <div className={css.sida}>
      <header className={css.topp}>
        <h1 className="rubrik">{t("rubrik")}</h1>
        <p className="ingress">{t("ingress")}</p>
        <fieldset className="falt">
          <legend className="etikett">{t("fraga")}</legend>
          <div className={delat.val} role="radiogroup" aria-label={t("fraga")} onKeyDown={piltangent}>
            {ordning.map((n) => <button key={n} type="button" role="radio" aria-checked={n === namn} tabIndex={n === namn ? 0 : -1} onClick={() => valj(n)} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible") && n !== namn) valj(n); }}>{t(`val.${n}`)}</button>)}
          </div>
        </fieldset>
      </header>
      <div className={css.scen} role="img" aria-label={t("bild", { namn: t(`satt.${namn}.namn`) })}>
        <div className={css.foto}>
          <Image src="/bilder/snorning.webp" alt="" fill sizes="(max-aspect-ratio: 1/1) 170vw, 62vw" quality={86} preload onLoad={() => sattSkon(true)} onError={() => sattSkon(true)} />
          {skon && <Snorduk key={namn} snorning={snorningar[namn]} visning={visning} vidSteg={sattNu} />}
        </div>
      </div>
      <div className={css.text}>
        <div aria-live="polite" className={css.namn}>
          <h2 className="mellan">{t(`satt.${namn}.namn`)}</h2>
          <p>{t(`satt.${namn}.varfor`)}</p>
        </div>
        <ol className={css.steg}>
          {steg.map((i) => (
            <li key={i} data-nu={i === nu || undefined}>
              <button type="button" aria-current={i === nu ? "step" : undefined} onClick={() => { sattNu(i); visa(i, i + 1); }}>
                <span className={css.nr} aria-hidden="true">{i + 1}</span>
                <span><span className="dold">{t("steg", { nr: i + 1 })}. </span>{t(`satt.${namn}.${i + 1}` as "satt.halen.1")}</span>
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="knapp knapp-ram" onClick={() => { sattNu(0); visa(0, alla); }}>{t("spela")}</button>
        <p className="tyst">{t("vansterfot")}</p>
        <p>{t("arlig")} <Link href="/fotpasset">{t("mat")}</Link></p>
      </div>
    </div>
  );
}
