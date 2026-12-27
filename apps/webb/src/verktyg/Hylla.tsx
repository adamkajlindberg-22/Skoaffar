"use client";

import { antalGanger, behover, kostnadPerGang, type Passvar } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { visaPris } from "@/lib/form";
import { exempelhylla, somPar } from "@/lib/hylla";
import { useInloggad } from "@/lib/konto";
import { andraHyllsko, GRANS_UTAN_KONTO, idag, taBortHyllsko, useKund, type Hyllsko } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { LaggTill } from "./LaggTill";
import { Vagg } from "./Vagg";
import css from "./Verktyg.module.css";

const svaren: Passvar[] = ["for_liten", "lite_liten", "perfekt", "lite_stor", "for_stor"];

/** Skohyllan. Kundens skor på en riktig hylla, med hur ofta de går och vad de behöver. */
export function Hylla({ skor }: { skor: Sko[] }) {
  const t = useTranslations("hyllan");
  const klient = useArKlient();
  const { hylla } = useKund();
  const [vald, valj] = useState<string | null>(null);
  const [oppen, oppna] = useState(false);
  const exempel = useMemo(() => exempelhylla(skor), [skor]);
  const arExempel = !klient || hylla.length === 0;
  const visa = arExempel ? exempel : hylla;
  const sko = visa.find((s) => s.id === vald) ?? visa[0] ?? null;
  const full = !useInloggad() && hylla.length >= GRANS_UTAN_KONTO.hylla;
  const knapp = full
    ? <p>{t("full")} <Link href="/konto">{t("tillKonto")}</Link></p>
    : <button type="button" className="knapp" onClick={() => oppna(true)}>{t("laggTill")}</button>;
  return (
    <>
      <div className={`innehall ${css.hyllhuvud}`}>
        <header className={css.topp}>
          <h1 className="rubrik">{t("rubrik")}</h1>
          <p className="ingress">{t("ingress")}</p>
        </header>
        <div className={css.hog}>{knapp}{arExempel && <p className="liten tyst">{t("exempel")}</p>}</div>
      </div>
      <Vagg skor={visa} vald={sko?.id ?? null} valj={valj} />
      <div className={`innehall ${css.under}`}>
        {sko && <Detalj key={sko.id} sko={sko} vara={skor.find((s) => s.handle === sko.handle)} exempel={arExempel} />}
        <div className={css.rad}>
          <Link href="/dagens-skor" className="knapp knapp-ram">{t("dagens")}</Link>
          <p className="liten tyst">{t("sparas")}</p>
        </div>
      </div>
      <LaggTill skor={skor} oppen={oppen} stang={() => oppna(false)} klar={(id) => { valj(id); oppna(false); }} />
    </>
  );
}

function Detalj({ sko, vara, exempel }: { sko: Hyllsko; vara?: Sko; exempel: boolean }) {
  const t = useTranslations("hyllan");
  const g = useTranslations("gemensamt");
  const sprak = useLocale();
  const [fragar, fraga] = useState(false);
  const nu = idag();
  const par = somPar(sko);
  const ganger = antalGanger(par);
  const kostnad = kostnadPerGang(par);
  const vard = behover(par, nu);
  const haftIdag = sko.burna.includes(nu);
  return (
    <section className={css.tva} data-topp="" aria-live="polite">
      <div className={css.hog}>
        <h2 className="mellan">{sko.namn}</h2>
        <p className={css.siffra}>{sko.paVag ? t("paVag") : ganger}{!sko.paVag && <small> {t("burna", { antal: ganger }).replace(/^\D*\d+\s*/, "")}</small>}</p>
      </div>
      <div className={css.hog}>
        <dl className={css.lista}>
          <Rad>{kostnad !== null ? t("perGang", { pris: visaPris({ belopp: kostnad, valuta: "SEK" }, sprak) }) : t("burna", { antal: ganger })}</Rad>
          <Rad>{vard ? <><span className="stark">{t(`vard.${vard}`)}</span> <Link href={{ pathname: "/skovard", query: { gor: vard } }}>{t("seHur")}</Link></> : t("bra")}</Rad>
        </dl>
        {!exempel && (sko.paVag
          ? <button type="button" className="knapp knapp-ram" onClick={() => andraHyllsko(sko.id, { paVag: false })}>{t("framme")}</button>
          : (
            <>
              <div className={css.rad}>
                <button type="button" className="knapp knapp-ram" aria-pressed={haftIdag} onClick={() => andraHyllsko(sko.id, (s) => ({ burna: haftIdag ? s.burna.filter((d) => d !== nu) : [...s.burna, nu] }))}>{t(haftIdag ? "angraIdag" : "idag")}</button>
                {vard && <button type="button" className="textknapp" onClick={() => andraHyllsko(sko.id, { vardad: nu })}>{t("skott")}</button>}
              </div>
              <div>
                <p className="stark" id="hursatt">{t("hurSatt")}</p>
                <div className={css.val} role="group" aria-labelledby="hursatt" style={{ marginTop: 8 }}>{svaren.map((s) => <button key={s} type="button" aria-pressed={sko.svar === s} onClick={() => andraHyllsko(sko.id, { svar: s })}>{t(`svar.${s}`)}</button>)}</div>
              </div>
            </>
          ))}
        <div className={css.rad}>
          {vara && <Link href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: vara.kategori, sko: vara.handle } }} className="textknapp">{t("tillSkon")}</Link>}
          {!exempel && !fragar && <button type="button" className="textknapp" onClick={() => fraga(true)}>{t("taBort")}</button>}
        </div>
        {fragar && (
          <div role="alertdialog" aria-label={t("taBort")} className={css.hog}>
            <p>{t("sakert", { namn: sko.namn })}</p>
            <div className={css.rad}>
              <button type="button" className="knapp knapp-ram" onClick={() => taBortHyllsko(sko.id)}>{g("taBort")}</button>
              <button type="button" className="textknapp" onClick={() => fraga(false)}>{g("avbryt")}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const Rad = ({ children }: { children: React.ReactNode }) => <div className={css.hyllrad}><dd>{children}</dd></div>;
