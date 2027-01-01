"use client";

import { behover, dagensPar, oppetKop, type Vaderlage } from "@kardua/passform";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Miljo } from "@/komponenter/Miljo";
import { Vaderstaplar } from "@/komponenter/Vaderstaplar";
import { bcp, kortnamn } from "@/lib/form";
import { exempelhylla, somPar } from "@/lib/hylla";
import { andraHyllsko, idag, kundforrad, useKund, type Hyllsko } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { useOppet } from "@/lib/oppet";
import { arStad, stader } from "@/lib/stader";
import { useVader } from "@/lib/vader";
import { Hyllbild, useHyllbild } from "./Hyllbild";
import css from "./Verktyg.module.css";
import egen from "./Dagenssida.module.css";

const lagen: Vaderlage[] = ["torrt", "regn", "slask", "minusgrader", "varme"];

/** Dagens skor. Vädret där du är, eller det du väljer själv, och ett par ur din egen hylla. Säljer inget om du redan har rätt sko. */
export function Dagenssida() {
  const t = useTranslations("dagens");
  const e = useTranslations("skoval.exempel");
  const h = useTranslations("hyllan");
  const vn = useTranslations("vader");
  const sprak = useLocale();
  const klient = useArKlient();
  const harVader = useOppet()?.vader;
  const { stad, hylla } = useKund();
  const vald = klient && harVader && arStad(stad) ? stad : null;
  const vader = useVader(vald);
  const [eget, sattEget] = useState<Vaderlage | null>(null);
  const [hoppa, sattHoppa] = useState<string[]>([]);
  const exempel = useMemo(() => exempelhylla(e), [e]);
  const egna = klient && hylla.length > 0;
  const mina: Hyllsko[] = egna ? hylla : exempel;

  const klart = vader.lage === "klart" ? vader : null;
  const lage: Vaderlage = eget ?? klart?.dagen.lage ?? "regn";
  const vet = eget !== null || klart !== null;
  const fran = eget ? null : (klart?.dagen.fran ?? null);
  const nu = klart?.dag ?? idag();
  const dagen = fran !== null && fran > 8 ? t(lage === "minusgrader" ? "snoFran" : lage === "slask" ? "slaskFran" : "regnFran", { tid: t(`klockan.${fran}` as "klockan.12") }) : t(`${eget ? "valt" : "idag"}.${lage}`);
  const kvar = mina.filter((s) => !hoppa.includes(s.id)).map((s) => ({ ...somPar(s), sko: s }));
  const par = dagensPar(kvar, lage, nu)?.sko ?? null;
  const vard = par && behover(somPar(par), nu);
  const retur = egna && par ? oppetKop(par, nu) : null;
  const tagna = par?.burna.includes(nu) ?? false;
  const manad = par?.vardad ? new Date(`${par.vardad}T12:00:00`).toLocaleDateString(bcp(sprak), { month: "long" }) : null;

  return (
    <>
      <Miljo bild={lage} hel className={egen.vader}>
        <h1 className={`hero-rubrik ${egen.rubrik}`} aria-live="polite">{vet ? <>{dagen}{par && <><br />{t("ta", { sko: egna ? kortnamn(par.namn) : par.namn.toLowerCase() })}</>}</> : t("valjRubrik")}</h1>
        {!klart && (
          <div className={egen.valj} role="group" aria-label={t("valjRubrik")}>
            {lagen.map((l) => <button key={l} type="button" aria-pressed={l === eget} onClick={() => { sattEget(l); sattHoppa([]); }}>{vn(l)}</button>)}
          </div>
        )}
      </Miljo>
      <div className={`innehall ${css.under}`}>
        <div className={css.tva} data-topp="">
          <div className={css.hog} aria-live="polite">
            {!vet ? (
              <>
                <h2 className="mellan">{t("valjText")}</h2>
                <Link href="/skohyllan" className="knapp">{t(egna ? "tillHyllan" : "laggTill")}</Link>
              </>
            ) : par ? (
              <>
                <h2 className="mellan">{kortnamn(par.namn)}. {t(`varfor.${lage}`)}</h2>
                {par.bild && <Paret key={par.id} sko={par} />}
                <p>{egna ? t("harDu") : t("exempelRad")}</p>
                {vard && <p className="stark">{manad ? t("senast", { manad }) : t("aldrig")} <Link href={{ pathname: "/skovard", query: { gor: vard, material: par.material } }}>{t("vard")}</Link></p>}
                {retur && <p>{t("gallerRetur", { dag: new Date(`${retur}T12:00:00`).toLocaleDateString(bcp(sprak), { day: "numeric", month: "long" }) })}</p>}
                {egna ? (
                  <div className={css.rad}>
                    <button type="button" className="knapp" disabled={tagna} onClick={() => andraHyllsko(par.id, (s) => ({ burna: [...s.burna, nu] }))}>{tagna ? t("tagna", { sko: kortnamn(par.namn), antal: par.burna.length + (par.forut ?? 0) }) : t("tagPa")}</button>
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
            {harVader && <div className="falt">
              <label htmlFor="stad">{t("stad")}</label>
              <select id="stad" className="inmatning" value={vald ?? ""} onChange={(e) => { kundforrad.skriv((k) => ({ ...k, stad: e.target.value || null })); sattEget(null); sattHoppa([]); }}>
                <option value="">{t("valjStad")}</option>
                {Object.entries(stader).map(([k, [namn]]) => <option key={k} value={k}>{namn}</option>)}
              </select>
            </div>}
            {klart && <Vaderstaplar timmar={klart.timmar} etikett={`${dagen} ${t("grader", { min: klart.dagen.min, max: klart.dagen.max })}`} />}
            {vader.lage === "fel" && <p role="status">{t("vaderFel")}</p>}
            {harVader && <p className="liten tyst">{t("kalla")}</p>}
            <div className={css.rad}>
              {vet && <Link href="/skohyllan" className="textknapp">{h("titel")}</Link>}
              <Link href="/packa" className="textknapp">{h("packa")}</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function Paret({ sko }: { sko: Hyllsko }) {
  const bild = useHyllbild(sko);
  return <div className={egen.sko} data-form={bild.sort}><Hyllbild {...bild} sizes="(min-width: 900px) 45vw, 90vw" /></div>;
}
