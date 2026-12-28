"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import type { EnkelVag } from "@/i18n/routing";
import { klass } from "@/lib/form";
import { useKorg, korgforrad } from "@/lib/korg";
import { useArKlient } from "@/lib/lager";
import { ropa } from "@/lib/ropa";
import { Ikon } from "./Ikon";
import { Ordmarke } from "./Ordmarke";
import css from "./Skal.module.css";
import { Skomeny } from "./Skomeny";

const huvud: { href: EnkelVag; namn: string }[] = [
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
    /* Laddas sidan om längre ner står man inte överst, även om inget har rört sig än. */
    if (forra >= 24) satt({ gomd: false, topp: false });
    addEventListener("scroll", f, { passive: true });
    return () => { removeEventListener("scroll", f); cancelAnimationFrame(id); };
  }, []);
  return lage;
}

/* Verktygen som inte har en egen plats i menyn. Där lyser Verktyg. */
const underVerktyg = new Set(["/fotpasset", "/skorontgen", "/svep", "/jamfor", "/dagens-skor", "/snorningen", "/packa", "/provrundan", "/matcha", "/hjalp-mig-valja"]);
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
  /* Sorterna under Skor. Öppnas med musen eller med knappen bredvid, och stängs när man går vidare. */
  const [oppen, sattOppen] = useState(false);
  const tid = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pil = useRef<HTMLButtonElement>(null);
  const strax = (v: boolean) => (e: PointerEvent) => { if (e.pointerType === "mouse") { clearTimeout(tid.current); tid.current = setTimeout(() => sattOppen(v), v ? 140 : 260); } };
  const stang = () => { clearTimeout(tid.current); sattOppen(false); };
  const [forraVag, sattForra] = useState(vag);
  if (forraVag !== vag) { sattForra(vag); sattOppen(false); }
  if (gomd && oppen) sattOppen(false);
  useEffect(() => {
    if (!oppen) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") { sattOppen(false); pil.current?.focus(); } };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [oppen]);
  const oppnaSok = () => ropa("kardua:sok");
  const oppnaKorg = () => korgforrad.skriv((k) => ({ ...k, oppen: true }));

  return (
    <>
      <header className={klass(css.meny, over && css.over)} data-gomd={gomd || undefined} data-topp={topp || undefined} data-oppen={oppen || undefined} onBlur={(e) => { if (oppen && !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget) stang(); }}>
        <Link href="/" className={css.logga} aria-label={t("meny.tillStart")}><Ordmarke tra /></Link>
        <button type="button" className={klass(css.val, css.mobil)} onClick={oppnaSok}>{t("meny.sok")}</button>
        <nav aria-label={t("meny.namn")} className={css.huvud}>
          <span className={css.skor} onPointerEnter={strax(true)} onPointerLeave={strax(false)}>
            <Link href="/skor" className={css.val} aria-current={har(vag, "/skor")} onClick={stang}>{t("meny.skor")}</Link>
            <button ref={pil} type="button" aria-expanded={oppen} aria-controls="skomeny" onClick={() => { clearTimeout(tid.current); sattOppen((v) => !v); }}><span className="dold">{t("meny.visaSorter")}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.2 10 4.2" /></svg></button>
            {/* Direkt efter knappen, så att tangentbordet går rätt in i den. Den ligger ändå över hela sidans bredd. */}
            <div id="skomeny" className={css.panel} hidden={!oppen}>{oppen && <Skomeny stang={stang} />}</div>
          </span>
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
