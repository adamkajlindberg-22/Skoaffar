"use client";

import { ovanform } from "@kardua/design";
import { bytStorlek, domProvrundan, langstaFoten, motsager, oppetKop, provfragor, provskal, provstalle, utrymme, type Provsvar } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Ogla } from "@/komponenter/Snore";
import { Uppifran } from "@/komponenter/Uppifran";
import { useAdress } from "@/lib/adress";
import { skrivTal } from "@/lib/form";
import { innermatt, sortenAv } from "@/lib/hylla";
import type { Skorna } from "@/lib/katalog";
import { andraHyllsko, framme, type Hyllsko, idag, useFotpass, useKund } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { doma, exempelfot, snorad } from "@/lib/passa";
import { medSkor } from "./medSkor";
import { Oppetkop } from "./Oppetkop";
import css from "./Provrunda.module.css";
import v from "./Verktyg.module.css";

const ordning = ["tarna", "bredden", "vristen", "halen"] as const;
type Fraga = (typeof ordning)[number];
const ANNAT = "annat";

/** Provrundan. Skorna har kommit: fyra frågor på golvet hemma, och sedan ett tydligt råd. */
export const Provrunda = medSkor(Rundan);

function Rundan({ skor }: Skorna) {
  const t = useTranslations("provrundan");
  const h = useTranslations("hyllan");
  const g = useTranslations("gemensamt");
  const sprak = useLocale();
  const klient = useArKlient();
  const fran = useAdress().get("sko");
  const { hylla } = useKund();
  const pass = useFotpass();
  const mina = klient ? hylla : [];
  const [val, valj] = useState<string | null>(fran);
  /* Det par som just har kommit är oftast det man vill prova. */
  const sko: Hyllsko | null = val === ANNAT ? null : (mina.find((s) => s.id === val) ?? mina.find((s) => s.paVag) ?? mina.find((s) => !s.svar) ?? null);
  const [harSnoren, sattSnoren] = useState(true);
  const vara = skor.find((s) => s.handle === sko?.handle);
  const vet = sko ? snorad(sko, vara) : null;
  const snoren = vet ?? harSnoren;
  const [steg, sattSteg] = useState(0);
  const [svar, sattSvar] = useState<Partial<Provsvar>>({});

  const rubrik = useRef<HTMLHeadingElement>(null);
  const ror = useRef(false);
  const runda = useRef<HTMLDivElement>(null);
  /* Skon och frågan ska synas tillsammans. Ryms de redan står sidan still. */
  useEffect(() => { if (!ror.current) return; rubrik.current?.focus({ preventScroll: true }); runda.current?.scrollIntoView({ block: "nearest" }); }, [steg]);
  const ga = (n: number) => { ror.current = true; sattSteg(n); };

  const typ = vara?.typ ?? (sko && sortenAv(sko)) ?? (snoren ? "sneaker" : "ballerina");
  const [min, max] = utrymme[typ];
  const fot = langstaFoten(pass?.par ?? exempelfot).fot.langd;
  const inre = (vara && innermatt(vara, sko?.eu ?? null)) ?? 280;

  const fraga = ordning[steg - 1];
  const dom = steg > ordning.length ? domProvrundan(svar as Provsvar, snoren) : null;
  const svara = <F extends Fraga>(f: F, s: Provsvar[F]) => {
    const alla = { ...svar, [f]: s };
    sattSvar(alla);
    ga(steg + 1);
    if (steg === ordning.length && sko) andraHyllsko(sko.id, { svar: domProvrundan(alla as Provsvar, snoren).svar, ...(sko.paVag && framme()) });
  };
  const zon: Fraga | null = fraga ?? (dom && provstalle(dom));

  return (
    <div ref={runda} className={css.runda}>
      <div className={css.vy} data-ljus="rontgen">
        <div className={css.sko}>
          <Uppifran fot={Math.min(fot, inre)} sko={inre} form={ovanform(sko || snoren ? typ : "", vara?.material.ovandel ?? sko?.material)} storlek={sko?.eu ?? 42} matt={false} sizes="(min-width: 900px) 56vw, 100vw" />
          {zon && <span className={css.skymd} data-zon={zon} />}
          {zon && <span key={zon} className={css.zon} data-zon={zon}><Ogla synlig /></span>}
        </div>
      </div>

      <div className={`${v.hog} ${css.text}`} aria-live="polite">
        {steg === 0 && (
          <>
            <h2 className="mellan" ref={rubrik} tabIndex={-1}>{t("innan")}</h2>
            <ol className={css.forst}>{(["kvall", "strumpor", "golv", "bada"] as const).map((n) => <li key={n}>{t(`forst.${n}`)}</li>)}</ol>
            {mina.length > 0 && (
              <fieldset className="falt">
                <legend className="etikett">{t("vilka")}</legend>
                <div className={v.val}>
                  {mina.map((s) => <button key={s.id} type="button" aria-pressed={s === sko} onClick={() => valj(s.id)}>{s.namn}</button>)}
                  <button type="button" aria-pressed={!sko} onClick={() => valj(ANNAT)}>{t("annat")}</button>
                </div>
              </fieldset>
            )}
            {vet === null && (
              <fieldset className="falt">
                <legend className="etikett">{t("snoren")}</legend>
                <div className={v.val}>
                  <button type="button" aria-pressed={harSnoren} onClick={() => sattSnoren(true)}>{g("ja")}</button>
                  <button type="button" aria-pressed={!harSnoren} onClick={() => sattSnoren(false)}>{g("nej")}</button>
                </div>
              </fieldset>
            )}
            <button type="button" className="knapp" onClick={() => { valj(sko?.id ?? ANNAT); ga(1); }}>{t("borja")}</button>
          </>
        )}

        {fraga && (
          <>
            <p className={`${v.steg} ${css.vilken}`}><span>{t("fraga", { nr: steg })}</span><button type="button" className="textknapp" onClick={() => ga(steg - 1)}>{steg > 1 ? t("forra") : g("tillbaka")}</button></p>
            <h2 className="rubrik" ref={rubrik} tabIndex={-1}>{t(`${fraga}.${fraga === "vristen" && !snoren ? "utan" : "rubrik"}` as "tarna.rubrik")}</h2>
            <p className="ingress">{t(`${fraga}.${fraga === "vristen" && !snoren ? "utanHjalp" : "hjalp"}` as "tarna.hjalp", { min, max })}</p>
            <div className={css.svar}>{provfragor[fraga].map((s) => <button key={s} type="button" className="knapp knapp-ram" onClick={() => svara(fraga, s)}>{t(`${fraga}.${s}` as "tarna.lagom")}</button>)}</div>
          </>
        )}

        {dom && <Domen dom={dom} svar={svar as Provsvar} snoren={snoren} sko={sko} vara={vara} rubrik={rubrik} />}
        {dom && (
          <div className={v.rad}>
            {sko && <p className="liten tyst">{t("sparat", { svar: h(`svar.${dom.svar}`).toLocaleLowerCase(sprak) })}</p>}
            <button type="button" className="textknapp" onClick={() => { sattSvar({}); ga(0); }}>{t("omigen")}</button>
          </div>
        )}
      </div>
    </div>
  );
}

function Domen({ dom, svar, snoren, sko, vara, rubrik }: { dom: ReturnType<typeof domProvrundan>; svar: Provsvar; snoren: boolean; sko: Hyllsko | null; vara?: Sko; rubrik: React.RefObject<HTMLHeadingElement | null> }) {
  const t = useTranslations("provrundan");
  const pas = useTranslations("passning");
  const sprak = useLocale();
  const pass = useFotpass();
  const { rad, snora } = dom;
  const byte = vara && sko?.eu && (rad === "storre" || rad === "mindre") ? bytStorlek(vara.storlekar, sko.eu, rad, vara.typ, pass?.par ?? null) : null;
  const ny = byte && skrivTal(byte.storlek.eu, sprak);
  /* Känslan i foten och måttet i fotpasset säger olika. Då är måttet oftast fel. */
  const nu = vara?.storlekar.find((s) => s.eu === sko?.eu);
  const enligt = vara && nu?.matt && pass ? doma(vara, nu, pass.par) : null;
  const krock = enligt !== null && motsager(rad, enligt.langd);
  const oppet = !!sko && oppetKop(sko, idag()) !== null;
  const skon = vara && { pathname: "/skor/[kategori]/[sko]" as const, params: { kategori: vara.kategori, sko: vara.handle } };
  return (
    <>
      <h2 className="rubrik" ref={rubrik} tabIndex={-1}>{ny ? t("dom.byt", { storlek: ny }) : t(`dom.${rad}`)}</h2>
      <p className="ingress">{t(`varfor.${provskal(dom, svar)}`)}</p>
      {byte && (
        <p>
          {byte.mm !== null ? t(byte.mm < 0 ? "kortare" : "langre", { ny: ny!, mm: Math.abs(byte.mm), nu: skrivTal(sko!.eu!, sprak), lager: String(byte.storlek.iLager) }) : t("lager", { ny: ny!, lager: String(byte.storlek.iLager) })}
          {byte.luft !== null && byte.luft >= 0 && !krock && ` ${t("blir", { mm: byte.luft })}`}
        </p>
      )}
      {krock && <p>{t("krock", { dom: pas(enligt.langd, { storlek: skrivTal(sko!.eu!, sprak) }) })}</p>}
      {vara && sko?.eu && !byte && (rad === "storre" || rad === "mindre") && <p>{t("finnsInte", { eu: skrivTal(sko.eu, sprak) })}</p>}
      <div className={v.rad}>
        {krock && <Link href="/fotpasset" className="knapp">{t("matOm")}</Link>}
        {rad === "behall" && <Link href="/skohyllan" className="knapp">{t("tillHyllan")}</Link>}
        {rad === "snora" && <Link href={{ pathname: "/snorningen", query: { var: snora! } }} className="knapp">{t("visaSnorning")}</Link>}
        {byte?.storlek.iLager && skon && <Link href={{ ...skon, query: { storlek: byte.storlek.eu } }} className={krock ? "knapp knapp-ram" : "knapp"}>{t("tillStorleken", { ny: ny! })}</Link>}
        {(rad === "storre" || rad === "mindre") && !krock && !byte?.storlek.iLager && <Link href={pass ? { pathname: "/skor", query: { sitter: 1 } } : "/fotpasset"} className="knapp">{t(pass ? "somSitter" : "mat")}</Link>}
        {rad === "bredare" && <Link href={{ pathname: "/skor", query: { last: "bred" } }} className="knapp">{t("bredLast")}</Link>}
        {rad !== "behall" && !oppet && <Link href="/frakt-och-retur" className="textknapp">{t("lamna")}</Link>}
      </div>
      {rad !== "behall" && (oppet ? <Oppetkop sko={sko!} /> : <p className="liten tyst">{t(vara ? "dagar" : "annanButik")}</p>)}
      {rad === "behall" && snoren && svar.tarna === "lagom" && <p className="liten tyst">{t("gaIn")}</p>}
    </>
  );
}
