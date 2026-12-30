"use client";

import { behover, langstaFoten } from "@kardua/passform";
import { useTranslations } from "next-intl";
import { Foto } from "@/komponenter/Foto";
import { Link } from "@/i18n/navigation";
import { somPar } from "@/lib/hylla";
import { idag, useFotpass, useGillade, useKund } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { utseende } from "@/lib/verktygsbild";
import { antalVerktyg, verktygsgrupper, verktygsvag, type Verktygsgrupp, type Verktygsnamn } from "@/lib/verktygen";
import css from "./Verktygslada.module.css";

/** Alla verktyg på en sida, efter vad man behöver just nu, med det kunden redan har sparat i vart och ett. */
export function Verktygslada({ skor }: { /** Skorna som finns i 3D. Den första ställs på golvet om kunden inte har gillat någon. */ skor: { kategori: string; handle: string }[] }) {
  const t = useTranslations("verktyg");
  const klient = useArKlient();
  const pass = useFotpass();
  const gillat = useGillade();
  const gillade = gillat.length;
  const sko = (klient && skor.find((s) => gillat.includes(s.handle))) || skor[0];
  const { hylla } = useKund();
  const vantar = hylla.filter((s) => behover(somPar(s), idag())).length;
  const mitt: Partial<Record<Verktygsnamn, string>> = !klient ? {} : {
    ...(pass && { fotpasset: t("fotpasset.har", { namn: pass.namn, mm: langstaFoten(pass.par).fot.langd }) }),
    ...(gillade && { svep: t("svep.har", { antal: gillade }) }),
    ...(hylla.length && { hyllan: t("hyllan.har", { antal: hylla.length }) }),
    ...(vantar && { skovard: t("skovard.har", { antal: vantar }) }),
  };
  const namnen = Object.keys(verktygsgrupper) as Verktygsgrupp[];
  const hoppa = (g: Verktygsgrupp) => { const el = document.getElementById(`grupp-${g}`); el?.scrollIntoView(); el?.focus({ preventScroll: true }); };
  return (
    <div className={css.sida}>
      <header className="innehall">
        <h1 className="rubrik">{t("rubrik")}</h1>
        <p className="ingress">{t("ingress", { antal: antalVerktyg(skor.length > 0) })}</p>
        <nav className={css.hopp} aria-label={t("grupper")}>{namnen.map((g) => <button key={g} type="button" className="textknapp" onClick={() => hoppa(g)}>{t(`grupp.${g}`)}</button>)}</nav>
      </header>
      {namnen.map((g, i) => {
        let kolumn = 0;
        return (
          <section key={g} aria-labelledby={`grupp-${g}`}>
            <h2 id={`grupp-${g}`} tabIndex={-1} className={`mellan innehall ${css.grupp}`}>{t(`grupp.${g}`)}</h2>
            <ul className={css.lada}>
              {verktygsgrupper[g].map((namn, j) => {
                const href = verktygsvag(namn, sko);
                if (!href) return null;
                const { bilder, bredd } = utseende[namn];
                const forst = kolumn % 12 === 0;
                kolumn += bredd;
                return (
                  <li key={namn} data-namn={namn} data-bredd={bredd} data-forst={forst || undefined}>
                    <Link href={href}>
                      <span className={css.bild}>{bilder.map(([src, fokus]) => <span key={src}><Foto src={src} alt="" fill sizes={`(min-width: 900px) ${Math.max(Math.round((bredd * 8.4) / bilder.length), 59)}vw, (min-width: 600px) 124vw, 100vw`} quality={86} preload={!i && !j} style={{ objectPosition: fokus }} /></span>)}</span>
                      <span className={css.text}>
                        <span className="mellan">{t(`${namn}.namn`)}</span>
                        <span>{t(`${namn}.text`)}</span>
                        {mitt[namn] && <span className="stark">{mitt[namn]}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
