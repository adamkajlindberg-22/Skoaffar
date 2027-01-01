"use client";

import { antalGanger, behover, kostnadPerGang, type Passvar } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Vitfoto } from "@/komponenter/Skobild";
import { Snorhjalp } from "@/komponenter/Snorhjalp";
import { Sparfel } from "@/komponenter/Sparfel";
import { bcp, skrivTal, visaPris } from "@/lib/form";
import { exempelhylla, innermatt, somPar } from "@/lib/hylla";
import { snorad } from "@/lib/passa";
import { andraHyllsko, framme, GRANS_UTAN_KONTO, idag, taBortHyllsko, useKund, type Hyllsko } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import type { Skorna } from "@/lib/katalog";
import { useFullt, useOppet } from "@/lib/oppet";
import { MITT } from "@/lib/vitbild";
import { AndraSko } from "./AndraSko";
import { Gain } from "./Gain";
import { useHyllbild } from "./Hyllbild";
import { LaggTill } from "./LaggTill";
import { medSkor } from "./medSkor";
import { Skoaret } from "./Skoaret";
import { Oppetkop } from "./Oppetkop";
import { Vagg } from "./Vagg";
import css from "./Verktyg.module.css";
import egen from "./Hylla.module.css";

const svaren: Passvar[] = ["for_liten", "lite_liten", "perfekt", "lite_stor", "for_stor"];

/** Skohyllan. Kundens skor på en riktig hylla, med hur ofta de går och vad de behöver. */
export const Hylla = medSkor(Hyllan);

function Hyllan({ skor, ...resten }: Skorna) {
  const t = useTranslations("hyllan");
  const e = useTranslations("skoval.exempel");
  const klient = useArKlient();
  const { hylla } = useKund();
  const [vald, valj] = useState<string | null>(null);
  const [oppen, oppna] = useState(false);
  const exempel = useMemo(() => exempelhylla(e), [e]);
  const arExempel = !klient || hylla.length === 0;
  const visa = arExempel ? exempel : hylla;
  const sko = visa.find((s) => s.id === vald) ?? visa[0] ?? null;
  const full = useFullt(hylla.length, GRANS_UTAN_KONTO.hylla);
  const kontoOppet = useOppet()?.konto;
  const mest = arExempel || hylla.length < 2 ? null : [...hylla].sort((a, b) => antalGanger(somPar(b)) - antalGanger(somPar(a)))[0]!;
  const mestGanger = mest ? antalGanger(somPar(mest)) : 0;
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
        <div className={css.hog}>{knapp}{arExempel ? <p className="liten tyst">{t("exempel")}</p> : mest && mestGanger > 0 && <p className="liten tyst">{t("summa", { antal: hylla.length, namn: mest.namn, ganger: mestGanger })}</p>}</div>
      </div>
      <Vagg skor={visa} vald={sko?.id ?? null} valj={valj} />
      <div className={`innehall ${css.under}`}>
        {sko && <Detalj key={sko.id} sko={sko} vara={skor.find((s) => s.handle === sko.handle)} exempel={arExempel} hylla={hylla} />}
        <div className={css.rad}>
          <Link href="/dagens-skor" className="knapp knapp-ram">{t("dagens")}</Link>
          <Link href="/packa" className="textknapp">{t("packa")}</Link>
          <p className="liten tyst">{t(kontoOppet ? "sparas" : "sparasBara")}</p>
        </div>
        <Sparfel />
      </div>
      <Skoaret hylla={visa} skor={skor} exempel={arExempel} />
      <LaggTill {...resten} skor={skor} oppen={oppen} stang={() => oppna(false)} klar={(id) => { valj(id); oppna(false); }} />
    </>
  );
}

function Detalj({ sko, vara, exempel, hylla }: { sko: Hyllsko; vara?: Sko; exempel: boolean; hylla: Hyllsko[] }) {
  const t = useTranslations("hyllan");
  const g = useTranslations("gemensamt");
  const sprak = useLocale();
  const [fragar, fraga] = useState(false);
  const [andrar, andra] = useState(false);
  const nu = idag();
  const par = somPar(sko);
  const ganger = antalGanger(par);
  const kostnad = kostnadPerGang(par);
  const vard = behover(par, nu);
  const haftIdag = sko.burna.includes(nu);
  return (
    <section className={css.tva} data-topp="" aria-live="polite">
      <div className={css.hog}>
        <div><h2 className="mellan">{sko.namn}</h2>{sko.eu !== null && <p className="tyst">{t("storlek", { eu: skrivTal(sko.eu, sprak) })}</p>}</div>
        {sko.paVag || ganger > 0
          ? <p className={css.siffra}>{sko.paVag ? t("paVag") : ganger}{!sko.paVag && <small> {t("burna", { antal: ganger }).replace(/^\D*\d+\s*/, "")}</small>}</p>
          : <p className="ingress">{t("burna", { antal: 0 })}.</p>}
      </div>
      <div className={css.hog}>
        <dl className={css.lista}>
          {kostnad !== null && <Rad>{t("perGang", { pris: visaPris({ belopp: kostnad, valuta: "SEK" }, sprak) })}</Rad>}
          <Rad>{vard ? <><span className="stark">{t(`vard.${vard}`)}</span> <Link href={{ pathname: "/skovard", query: { gor: vard, material: sko.material } }}>{t("seHur")}</Link></> : t("bra")}</Rad>
        </dl>
        {!exempel && <Oppetkop sko={sko} />}
        {!exempel && <Gain sko={sko} />}
        {!exempel && (sko.paVag
          ? (
            <div className={css.rad}>
              <Link href={{ pathname: "/provrundan", query: { sko: sko.id } }} className="knapp knapp-ram">{t("prova")}</Link>
              <button type="button" className="textknapp" onClick={() => andraHyllsko(sko.id, framme(nu))}>{t("framme")}</button>
            </div>
          )
          : (
            <>
              <div className={css.rad}>
                <button type="button" className="knapp knapp-ram" aria-pressed={haftIdag} onClick={() => andraHyllsko(sko.id, (s) => ({ burna: haftIdag ? s.burna.filter((d) => d !== nu) : [...s.burna, nu] }))}>{t(haftIdag ? "angraIdag" : "idag")}</button>
                {vard && <button type="button" className="textknapp" onClick={() => andraHyllsko(sko.id, { vardad: nu })}>{t("skott")}</button>}
              </div>
              <Dagarna sko={sko} hylla={hylla} nu={nu} />
              {vara && sko.eu === null && (
                <div>
                  <p className="stark" id="vilkenstorlek">{t("vilkenStorlek")}</p>
                  <p className="liten tyst">{t("storlekHjalp")}</p>
                  <div className={css.val} role="group" aria-labelledby="vilkenstorlek" style={{ marginTop: 8 }}>{vara.storlekar.map((s) => <button key={s.eu} type="button" onClick={() => andraHyllsko(sko.id, { eu: s.eu, inre: innermatt(vara, s.eu) })}>{skrivTal(s.eu, sprak)}</button>)}</div>
                </div>
              )}
              <div>
                <p className="stark" id="hursatt">{t("hurSatt")}</p>
                <div className={css.val} role="group" aria-labelledby="hursatt" style={{ marginTop: 8 }}>{svaren.map((s) => <button key={s} type="button" aria-pressed={sko.svar === s} onClick={() => andraHyllsko(sko.id, { svar: s })}>{t(`svar.${s}`)}</button>)}</div>
                {sko.svar ? <Snorhjalp className={egen.snora} snoren={snorad(sko, vara) ?? true} passning={sko.svar} /> : <p className={egen.snora}>{t("osaker")} <Link href={{ pathname: "/provrundan", query: { sko: sko.id } }}>{t("prova")}</Link></p>}
              </div>
            </>
          ))}
        <div className={css.rad}>
          {vara && <Link href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: vara.kategori, sko: vara.handle } }} className="textknapp">{t("tillSkon")}</Link>}
          {!exempel && <button type="button" className="textknapp" onClick={() => andra(true)}>{t("andra")}<span className="dold"> {sko.namn}</span></button>}
          {!exempel && !fragar && <button type="button" className="textknapp" onClick={() => fraga(true)}>{t("taBort")}</button>}
        </div>
        {!exempel && <AndraSko sko={sko} vara={vara} oppen={andrar} stang={() => andra(false)} />}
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

/** De senaste fjorton dagarna, med skorna man hade. Ett tryck på en dag man glömt räcker. */
function Dagarna({ sko, hylla, nu }: { sko: Hyllsko; hylla: Hyllsko[]; nu: string }) {
  const t = useTranslations("hyllan");
  const sprak = bcp(useLocale());
  const dagar = Array.from({ length: 14 }, (_, i) => { const d = new Date(`${nu}T12:00:00`); d.setDate(d.getDate() - 13 + i); return d; });
  return (
    <div>
      <p className="stark" id="dagarna">{t("dagar")}</p>
      <p className="liten tyst">{t("dagarHjalp")}</p>
      <div className={egen.dagar} role="group" aria-labelledby="dagarna">
        {dagar.map((d) => {
          const dag = idag(d);
          const buren = sko.burna.includes(dag);
          const namn = d.toLocaleDateString(sprak, { weekday: "long", day: "numeric", month: "long" });
          const andra = hylla.filter((s) => s.id !== sko.id && s.burna.includes(dag));
          const visas = [...(buren ? [sko] : []), ...andra].slice(0, 2);
          return (
            <button key={dag} type="button" aria-pressed={buren} aria-label={`${t(buren ? "dagBuren" : "dagInte", { dag: namn })}${andra.length ? `. ${t("dagAndra", { namn: andra.map((s) => s.namn).join(", ") })}` : ""}`} onClick={() => andraHyllsko(sko.id, (s) => ({ burna: buren ? s.burna.filter((x) => x !== dag) : [...s.burna, dag].sort() }))}>
              <span>{d.toLocaleDateString(sprak, { weekday: "short" }).replace(".", "")}</span>{d.getDate()}
              <span className={egen.haft}>{visas.map((s) => <Miniatyr key={s.id} sko={s} annan={s.id !== sko.id} />)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Miniatyr({ sko, annan }: { sko: Hyllsko; annan: boolean }) {
  const { fil, vitt, fel } = useHyllbild(sko);
  return <span data-annan={annan || undefined}>{vitt ? <Vitfoto src={fil} vitt={vitt} ruta={1.8} plats={MITT} alt="" sizes="64px" quality={86} onError={fel} /> : <Image src={fil} alt="" fill sizes="64px" quality={86} unoptimized={fil.startsWith("data:")} onError={fel} />}</span>;
}

const Rad = ({ children }: { children: React.ReactNode }) => <div className={css.hyllrad}><dd>{children}</dd></div>;
