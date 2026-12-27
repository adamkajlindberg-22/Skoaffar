"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Film } from "@/komponenter/Film";
import { Lampa } from "@/komponenter/Lampa";
import css from "./Vaggen.module.css";

/** Scen 1. Skon på väggen, med lampan. Skrollar man vidare går filmen över i genomlysning. */
export function Vaggen({ dag, rontgen }: { dag: ReactNode; rontgen: ReactNode }) {
  const t = useTranslations("start");
  const [hel, satt] = useState(false);
  const [mobil, sattMobil] = useState(false);

  useEffect(() => {
    const m = matchMedia("(max-aspect-ratio: 1/1)");
    const f = () => sattMobil(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);

  useEffect(() => {
    if (!hel) return;
    const rot = document.documentElement;
    rot.style.setProperty("--menyfarg", "var(--kalk)");
    rot.dataset.genomlyst = "";
    const f = () => { if (scrollY > innerHeight * 0.12) satt(false); };
    addEventListener("scroll", f, { passive: true });
    return () => {
      rot.style.removeProperty("--menyfarg");
      delete rot.dataset.genomlyst;
      removeEventListener("scroll", f);
    };
  }, [hel]);

  return (
    <Film
      namn="vaggen"
      langd={2.2}
      start={0.08}
      slut={0.94}
      nere
      className={css.vagg}
      stilla={
        <Lampa
          key={mobil ? "m" : "d"}
          className={css.lampa}
          dag={dag}
          rontgen={rontgen}
          hel={hel}
          vila={mobil ? { x: 70, y: 60.7 } : { x: 75.6, y: 53.5 }}
          granser={mobil ? { x: [15, 86], y: [50, 61] } : { x: [30, 86], y: [48, 56] }}
          storlek={mobil ? 0.405 : 0.214}
        />
      }
    >
      <div className={css.forsta} data-hel={hel || undefined}>
        <div className={css.lamptext}>
          <p className="stark">{t("hero.lampa")}</p>
          <button type="button" className="textknapp" aria-pressed={hel} onClick={() => satt((v) => !v)}>{hel ? t("hero.dagsljus") : t("hero.hela")}</button>
        </div>
        <div className={css.text}>
          <h1 className="hero-rubrik">{t("hero.rubrik")}</h1>
          <div className={css.rad}>
            <p className="ingress">{t("hero.ingress")}</p>
            <div className={css.knappar}>
              <Link href="/fotpasset" className="knapp knapp-kalk">{t("hero.mat")}</Link>
              <Link href="/skor" className={`knapp ${css.ramknapp}`}>{t("hero.seSkorna")}</Link>
            </div>
          </div>
        </div>
      </div>
      <p className={`${css.mitt} rubrik`}>{t("film.mitt")}</p>
      <p className={`${css.slut} rubrik`}>{t("film.slut")}</p>
    </Film>
  );
}
