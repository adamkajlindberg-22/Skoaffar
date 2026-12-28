"use client";

import { behover, langstaFoten } from "@kardua/passform";
import { useTranslations } from "next-intl";
import { Foto } from "@/komponenter/Foto";
import { Link } from "@/i18n/navigation";
import { somPar } from "@/lib/hylla";
import { idag, useFotpass, useGillade, useKund } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { verktygsgrupper, verktygsvag, type Verktygsgrupp, type Verktygsnamn } from "@/lib/verktygen";
import css from "./Verktygslada.module.css";

interface Utseende {
  /** Fotot, och den punkt i det som alltid ska synas. Jämför visar två skor bredvid varandra. */
  bilder: [src: string, fokus: string][];
  /** Hur många av tolv kolumner fotot får på dator. */
  bredd: 4 | 5 | 7 | 8 | 12;
}

const utseende: Record<Verktygsnamn, Utseende> = {
  fotpasset: { bilder: [["/bilder/fotpass.webp", "62% 40%"]], bredd: 7 },
  rontgen: { bilder: [["/bilder/omvag-rontgen.webp", "50% 46%"]], bredd: 5 },
  matcha: { bilder: [["/bilder/matcha-1.webp", "50% 78%"], ["/bilder/matcha-2.webp", "50% 78%"], ["/bilder/matcha-3.webp", "50% 78%"]], bredd: 12 },
  jamfor: { bilder: [["/bilder/omvag.webp", "50% 50%"], ["/bilder/kvarter.webp", "50% 50%"]], bredd: 4 },
  svep: { bilder: [["/bilder/svep.webp", "78% 50%"]], bredd: 4 },
  fraga: { bilder: [["/bilder/disk.webp", "62% 88%"]], bredd: 4 },
  golvet: { bilder: [["/bilder/torg-par.webp", "62% 78%"]], bredd: 7 },
  studion: { bilder: [["/bilder/studio.webp", "50% 70%"]], bredd: 5 },
  provrundan: { bilder: [["/bilder/provrunda.webp", "72% 78%"]], bredd: 12 },
  hyllan: { bilder: [["/bilder/hyllan-fylld.webp", "46% 50%"]], bredd: 7 },
  dagens: { bilder: [["/bilder/regn.webp", "52% 72%"]], bredd: 5 },
  snorningen: { bilder: [["/bilder/snorning.webp", "50% 40%"]], bredd: 4 },
  packa: { bilder: [["/bilder/packa.webp", "88% 60%"]], bredd: 8 },
  skovard: { bilder: [["/bilder/skovard.webp", "60% 60%"]], bredd: 7 },
  laga: { bilder: [["/bilder/verkstad.webp", "24% 90%"]], bredd: 5 },
};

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
        <p className="ingress">{t("ingress")}</p>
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
                      <span className={css.bild}>{bilder.map(([src, fokus]) => <span key={src}><Foto src={src} alt="" fill sizes={`(min-width: 900px) ${Math.max(Math.round(bredd * 8.4), 42)}vw, 100vw`} quality={86} preload={!i && !j} style={{ objectPosition: fokus }} /></span>)}</span>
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
