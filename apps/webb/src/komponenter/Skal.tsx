"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import type { EnkelVag } from "@/i18n/routing";
import { klass } from "@/lib/form";
import { useKorg, korgforrad } from "@/lib/korg";
import { useArKlient } from "@/lib/lager";
import { Ikon } from "./Ikon";
import { Ordmarke } from "./Ordmarke";
import css from "./Skal.module.css";

const huvud: { href: EnkelVag; namn: string }[] = [
  { href: "/skor", namn: "skor" },
  { href: "/skorontgen", namn: "rontgen" },
  { href: "/studion", namn: "studion" },
  { href: "/skovard", namn: "skovard" },
  { href: "/fraga", namn: "fraga" },
];
const flikar = [
  { href: "/skor", namn: "skor", ikon: "sko" },
  { href: "/skorontgen", namn: "rontgen", ikon: "rontgen" },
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

const hor = (vag: string, href: string) => vag === href || vag.startsWith(`${href}/`);

export function Skal() {
  const t = useTranslations();
  const vag = usePathname();
  const { gomd, topp } = useGomd();
  const klient = useArKlient();
  const { korg } = useKorg();
  const antal = klient ? (korg?.rader.reduce((n, r) => n + r.antal, 0) ?? 0) : 0;
  const over = vag === "/";
  const oppnaSok = () => window.dispatchEvent(new CustomEvent("kardua:sok"));
  const oppnaKorg = () => korgforrad.skriv((k) => ({ ...k, oppen: true }));

  return (
    <>
      <header className={klass(css.meny, over && css.over)} data-gomd={gomd || undefined} data-topp={topp || undefined}>
        <button type="button" className={klass(css.val, css.mobil)} onClick={oppnaSok}>{t("meny.sok")}</button>
        <Link href="/" className={css.logga} aria-label={t("meny.tillStart")}><Ordmarke tra /></Link>
        <nav aria-label={t("meny.namn")} className={css.huvud}>
          {huvud.map(({ href, namn }) => (
            <Link key={href} href={href} className={css.val} aria-current={hor(vag, href) ? "page" : undefined}>{t(`meny.${namn}` as "meny.skor")}</Link>
          ))}
        </nav>
        <div className={css.hoger}>
          <button type="button" className={klass(css.val, css.dator)} onClick={oppnaSok}>{t("meny.sok")}</button>
          <Link href="/skohyllan" className={klass(css.val, css.dator)} aria-current={hor(vag, "/skohyllan") ? "page" : undefined}>{t("meny.hyllan")}</Link>
          <Link href="/konto" className={klass(css.val, css.dator)} aria-current={hor(vag, "/konto") ? "page" : undefined}>{t("meny.konto")}</Link>
          <button type="button" className={css.val} onClick={oppnaKorg} aria-label={t("meny.varukorgAntal", { antal })}>
            {t("meny.varukorg")}{antal > 0 && <span className={css.antal}>{antal}</span>}
          </button>
        </div>
      </header>
      <nav aria-label={t("flikar.namn")} className={css.flikar} data-gomd={gomd || undefined}>
        {flikar.map(({ href, namn, ikon }) => {
          const aktiv = hor(vag, href);
          return (
            <Link key={href} href={href} aria-current={aktiv ? "page" : undefined}>
              <Ikon namn={ikon} aktiv={aktiv} />
              {t(`flikar.${namn}`)}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
