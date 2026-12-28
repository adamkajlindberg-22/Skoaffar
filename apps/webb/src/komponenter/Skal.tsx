"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import type { EnkelVag } from "@/i18n/routing";
import { klass } from "@/lib/form";
import { useKorg, korgforrad } from "@/lib/korg";
import { useArKlient } from "@/lib/lager";
import { ropa } from "@/lib/ropa";
import { Ikon } from "./Ikon";
import { Ordmarke } from "./Ordmarke";
import css from "./Skal.module.css";

const huvud: { href: EnkelVag; namn: string }[] = [
  { href: "/skor", namn: "skor" },
  { href: "/verktyg", namn: "verktyg" },
  { href: "/studion", namn: "studion" },
  { href: "/skovard", namn: "skovard" },
  { href: "/fraga", namn: "fraga" },
];
const flikar = [
  { href: "/skor", namn: "skor", ikon: "sko" },
  { href: "/verktyg", namn: "verktyg", ikon: "verktyg" },
  { href: "/studion", namn: "studion", ikon: "studio" },
  { href: "/skohyllan", namn: "hyllan", ikon: "hylla" },
  { href: "/fraga", namn: "fraga", ikon: "fraga" },
] as const;

/** Göms när man skrollar ner och kommer tillbaka när man skrollar upp. */
function useGomd() {
  const [lage, satt] = useState({ gomd: false, topp: true });
  useEffect(() => {
    let forra = scrollY;
    let id = 0;
    const las = () => {
      id = 0;
      const y = Math.max(0, scrollY);
      const topp = y < 24;
      if (topp || Math.abs(y - forra) > 10) {
        const gomd = !topp && y > forra && y > 120;
        satt((n) => (n.gomd === gomd && n.topp === topp ? n : { gomd, topp }));
        forra = y;
      }
    };
    const f = () => { id ||= requestAnimationFrame(las); };
    las();
    addEventListener("scroll", f, { passive: true });
    return () => { removeEventListener("scroll", f); cancelAnimationFrame(id); };
  }, []);
  return lage;
}

/* Verktygen som inte har en egen plats i menyn. Där lyser Verktyg. */
const underVerktyg = new Set(["/fotpasset", "/skorontgen", "/svep", "/jamfor", "/dagens-skor", "/snorningen", "/packa", "/provrundan"]);
const hor = (vag: string, href: string) => vag === href || vag.startsWith(`${href}/`);
const har = (vag: string, href: string) => (hor(vag, href) ? "page" : href === "/verktyg" && underVerktyg.has(vag) ? "true" : undefined);

export function Skal() {
  const t = useTranslations();
  const vag = usePathname();
  const { gomd, topp } = useGomd();
  const klient = useArKlient();
  const { korg } = useKorg();
  const antal = klient ? (korg?.rader.reduce((n, r) => n + r.antal, 0) ?? 0) : 0;
  const over = vag === "/";
  const oppnaSok = () => ropa("kardua:sok");
  const oppnaKorg = () => korgforrad.skriv((k) => ({ ...k, oppen: true }));

  return (
    <>
      <header className={klass(css.meny, over && css.over)} data-gomd={gomd || undefined} data-topp={topp || undefined}>
        <button type="button" className={klass(css.val, css.mobil)} onClick={oppnaSok}>{t("meny.sok")}</button>
        <Link href="/" className={css.logga} aria-label={t("meny.tillStart")}><Ordmarke tra /></Link>
        <nav aria-label={t("meny.namn")} className={css.huvud}>
          {huvud.map(({ href, namn }) => (
            <Link key={href} href={href} className={css.val} aria-current={har(vag, href)}>{t(`meny.${namn}` as "meny.skor")}</Link>
          ))}
        </nav>
        <div className={css.hoger}>
          <button type="button" className={klass(css.val, css.dator)} onClick={oppnaSok}>{t("meny.sok")}</button>
          <Link href="/skohyllan" className={klass(css.val, css.dator)} aria-current={hor(vag, "/skohyllan") ? "page" : undefined}>{t("meny.hyllan")}</Link>
          <Link href="/konto" className={klass(css.val, css.dator)} aria-current={hor(vag, "/konto") ? "page" : undefined}>{t("meny.konto")}</Link>
          <button type="button" className={css.val} onClick={oppnaKorg}>
            <span className={css.dator}>{t("meny.varukorg")}</span><span className={css.mobil}>{t("meny.korg")}</span>{antal > 0 && <span className={css.antal} aria-hidden="true">{antal}</span>}<span className="dold">{t("meny.korgAntal", { antal })}</span>
          </button>
        </div>
      </header>
      <nav aria-label={t("flikar.namn")} className={css.flikar} data-gomd={gomd || undefined}>
        {flikar.map(({ href, namn, ikon }) => {
          const aktiv = har(vag, href);
          return (
            <Link key={href} href={href} aria-current={aktiv}>
              <Ikon namn={ikon} aktiv={!!aktiv} />
              {t(`flikar.${namn}`)}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
