"use client";

import { behover, valjPar, type Vaderlage } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Miljo } from "@/komponenter/Miljo";
import { Vaderstaplar } from "@/komponenter/Vaderstaplar";
import { bcp } from "@/lib/form";
import { exempelhylla, somPar } from "@/lib/hylla";
import { andraHyllsko, idag, kundforrad, useKund, type Hyllsko } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { arStad, stader } from "@/lib/stader";
import { exempeldag, useVader } from "@/lib/vader";
import css from "./Verktyg.module.css";
import egen from "./Dagenssida.module.css";

const lagen: Vaderlage[] = ["torrt", "regn", "slask", "minusgrader", "varme"];

/** Dagens skor. Vädret där du är, och ett par ur din egen hylla. Säljer inget om du redan har rätt sko. */
export function Dagenssida({ skor }: { skor: Sko[] }) {
  const t = useTranslations("dagens");
  const h = useTranslations("hyllan");
  const vn = useTranslations("vader");
  const sprak = useLocale();
  const klient = useArKlient();
  const { stad, hylla } = useKund();
  const vald = klient && arStad(stad) ? stad : null;
  const vader = useVader(vald);
  const [eget, sattEget] = useState<Vaderlage | null>(null);
  const [hoppa, sattHoppa] = useState<string[]>([]);
  const exempel = useMemo(() => exempelhylla(skor), [skor]);
  const egna = klient && hylla.length > 0;
  const mina: Hyllsko[] = egna ? hylla : exempel;

  const klart = vader.lage === "klart" ? vader : null;
  const lage: Vaderlage = eget ?? klart?.dagen.lage ?? "regn";
  const fran = eget ? null : klart ? klart.dagen.fran : 12;
  const nu = klart?.dag ?? idag();
  const dagen = fran !== null && fran > 8 ? t(lage === "minusgrader" ? "snoFran" : lage === "slask" ? "slaskFran" : "regnFran", { tid: t(`klockan.${fran}` as "klockan.12") }) : t(`idag.${lage}`);
  const kvar = mina.filter((s) => !hoppa.includes(s.id)).map((s) => ({ ...somPar(s), sko: s }));
  const par = valjPar(kvar, lage, nu)?.sko ?? null;
  const vard = par && behover(somPar(par), nu);
  const tagna = par?.burna.includes(nu) ?? false;
  const manad = par?.vardad ? new Date(`${par.vardad}T12:00:00`).toLocaleDateString(bcp(sprak), { month: "long" }) : null;

  return (
    <>
      <Miljo key={lage} bild={lage} hel>
        <h1 className="hero-rubrik">{dagen}{par && <><br />{t("ta", { sko: par.namn })}</>}</h1>
      </Miljo>
      <div className={`innehall ${css.under}`}>
        <div className={css.tva} data-topp="">
          <div className={css.hog} aria-live="polite">
            {par ? (
              <>
                <h2 className="mellan">{par.namn}. {t(`varfor.${lage}`)}</h2>
                {par.bild && par.form && <Image src={par.bild} alt="" width={par.form === "hog" ? 1488 : 1736} height={par.form === "hog" ? 1036 : 700} sizes="(min-width: 900px) 45vw, 90vw" quality={86} className={egen.sko} />}
                <p>{egna ? t("harDu") : t("exempelRad")}</p>
                {vard && <p className="stark">{manad ? t("senast", { manad }) : t("aldrig")} <Link href={{ pathname: "/skovard", query: { gor: vard } }}>{t("vard")}</Link></p>}
                {egna ? (
                  <div className={css.rad}>
                    <button type="button" className="knapp" disabled={tagna} onClick={() => andraHyllsko(par.id, (s) => ({ burna: [...s.burna, nu] }))}>{tagna ? t("tagna", { sko: par.namn, antal: par.burna.length + (par.forut ?? 0) }) : t("tagPa")}</button>
                    <button type="button" className="textknapp" onClick={() => sattHoppa((x) => [...x, par.id])}>{t("annat")}</button>
                  </div>
                ) : <Link href="/skohyllan" className="knapp">{t("laggTill")}</Link>}
              </>
            ) : (
              <>
                <h2 className="mellan">{t(hoppa.length ? "ingetAnnat" : "ingetPar")}</h2>
                <div className={css.rad}>
                  {hoppa.length > 0 && <button type="button" className="knapp" onClick={() => sattHoppa([])}>{t("annat")}</button>}
                  <Link href={{ pathname: "/skor", query: { vader: lage } }} className="knapp knapp-ram">{t("seSkor", { vader: vn(lage).toLowerCase() })}</Link>
                </div>
              </>
            )}
          </div>
          <div className={css.hog}>
            <div className="falt">
              <label htmlFor="stad">{t("stad")}</label>
              <select id="stad" className="inmatning" value={vald ?? ""} onChange={(e) => { kundforrad.skriv((k) => ({ ...k, stad: e.target.value || null })); sattEget(null); sattHoppa([]); }}>
                <option value="">{t("valjStad")}</option>
                {Object.entries(stader).map(([k, [namn]]) => <option key={k} value={k}>{namn}</option>)}
              </select>
            </div>
            {(klart || !vald) && !eget && <Vaderstaplar timmar={klart?.timmar ?? exempeldag} etikett={`${dagen} ${t("grader", { min: klart?.dagen.min ?? 1, max: klart?.dagen.max ?? 4 })}`} />}
            {vader.lage === "fel" && <p role="status">{t("vaderFel")}</p>}
            {(vader.lage === "fel" || !vald) && (
              <fieldset className="falt">
                <legend className="etikett">{t("valjVader")}</legend>
                <div className={css.val}>{lagen.map((l) => <button key={l} type="button" aria-pressed={l === lage} onClick={() => { sattEget(l); sattHoppa([]); }}>{vn(l)}</button>)}</div>
              </fieldset>
            )}
            <p className="liten tyst">{t("kalla")}</p>
            <Link href="/skohyllan" className="textknapp">{h("titel")}</Link>
          </div>
        </div>
      </div>
    </>
  );
}
