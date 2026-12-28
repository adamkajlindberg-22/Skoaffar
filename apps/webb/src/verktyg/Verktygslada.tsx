"use client";

import { behover, langstaFoten } from "@kardua/passform";
import { useTranslations } from "next-intl";
import Image from "next/image";
import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { somPar } from "@/lib/hylla";
import { idag, useFotpass, useGillade, useKund } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import css from "./Verktygslada.module.css";

type Namn = "fotpasset" | "rontgen" | "jamfor" | "svep" | "fraga" | "golvet" | "studion" | "provrundan" | "hyllan" | "dagens" | "packa" | "snorningen" | "skovard" | "laga";
interface Verktyg {
  namn: Namn;
  href: ComponentProps<typeof Link>["href"];
  /** Fotot, och den punkt i det som alltid ska synas. Jämför visar två skor bredvid varandra. */
  bilder: [src: string, fokus: string][];
  /** Hur många av tolv kolumner fotot får på dator. */
  bredd: 4 | 5 | 7 | 8 | 12;
}
type Grupp = "hitta" | "prova" | "ha";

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
  const mitt: Partial<Record<Namn, string>> = !klient ? {} : {
    ...(pass && { fotpasset: t("fotpasset.har", { namn: pass.namn, mm: langstaFoten(pass.par).fot.langd }) }),
    ...(gillade && { svep: t("svep.har", { antal: gillade }) }),
    ...(hylla.length && { hyllan: t("hyllan.har", { antal: hylla.length }) }),
    ...(vantar && { skovard: t("skovard.har", { antal: vantar }) }),
  };
  const grupper: Record<Grupp, Verktyg[]> = {
    hitta: [
      { namn: "fotpasset", href: "/fotpasset", bilder: [["/bilder/fotpass.webp", "62% 40%"]], bredd: 7 },
      { namn: "rontgen", href: "/skorontgen", bilder: [["/bilder/omvag-rontgen.webp", "50% 46%"]], bredd: 5 },
      { namn: "jamfor", href: "/jamfor", bilder: [["/bilder/omvag.webp", "50% 50%"], ["/bilder/kvarter.webp", "50% 50%"]], bredd: 4 },
      { namn: "svep", href: "/svep", bilder: [["/bilder/svep.webp", "78% 50%"]], bredd: 4 },
      { namn: "fraga", href: "/fraga", bilder: [["/bilder/disk.webp", "62% 88%"]], bredd: 4 },
    ],
    prova: [
      ...(sko ? [{ namn: "golvet", href: { pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle }, query: { golv: "" } }, bilder: [["/bilder/torg-par.webp", "62% 78%"]], bredd: 7 } satisfies Verktyg] : []),
      { namn: "studion", href: "/studion", bilder: [["/bilder/studio.webp", "50% 70%"]], bredd: 5 },
      { namn: "provrundan", href: "/provrundan", bilder: [["/bilder/provrunda.webp", "72% 78%"]], bredd: 12 },
    ],
    ha: [
      { namn: "hyllan", href: "/skohyllan", bilder: [["/bilder/hyllan-fylld.webp", "46% 50%"]], bredd: 7 },
      { namn: "dagens", href: "/dagens-skor", bilder: [["/bilder/regn.webp", "52% 72%"]], bredd: 5 },
      { namn: "snorningen", href: "/snorningen", bilder: [["/bilder/snorning.webp", "50% 40%"]], bredd: 4 },
      { namn: "packa", href: "/packa", bilder: [["/bilder/packa.webp", "88% 60%"]], bredd: 8 },
      { namn: "skovard", href: "/skovard", bilder: [["/bilder/skovard.webp", "60% 60%"]], bredd: 7 },
      { namn: "laga", href: { pathname: "/skovard", query: { visa: "laga" } }, bilder: [["/bilder/verkstad.webp", "24% 90%"]], bredd: 5 },
    ],
  };
  const namnen = Object.keys(grupper) as Grupp[];
  const hoppa = (g: Grupp) => { const el = document.getElementById(`grupp-${g}`); el?.scrollIntoView(); el?.focus({ preventScroll: true }); };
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
              {grupper[g].map(({ namn, href, bilder, bredd }, j) => {
                const forst = kolumn % 12 === 0;
                kolumn += bredd;
                return (
                  <li key={namn} data-namn={namn} data-bredd={bredd} data-forst={forst || undefined}>
                    <Link href={href}>
                      <span className={css.bild}>{bilder.map(([src, fokus]) => <span key={src}><Image src={src} alt="" fill sizes={`(min-width: 900px) ${Math.max(Math.round(bredd * 8.4), 42)}vw, 100vw`} quality={86} preload={!i && !j} style={{ objectPosition: fokus }} /></span>)}</span>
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
