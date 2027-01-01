"use client";

import { arVardmaterial, behover, raknasSomVard, syslor, sysslaFor, vardmaterial, type Syssla, type Vardmaterial } from "@kardua/passform";
import type { Vardvara } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { useAdress } from "@/lib/adress";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Vardval } from "@/butik/Under";
import { somPar } from "@/lib/hylla";
import { andraHyllsko, idag, useKund } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { Laga } from "./Laga";
import css from "./Verktyg.module.css";
import egen from "./Vardguide.module.css";

/** Det man behöver till varje syssla, viktigast först. */
const saker: Record<Syssla, string[]> = { kram: ["kram", "borste"], impregnering: ["impregnering", "borste"], borste: ["borste", "impregnering"], rengoring: ["rengoring", "impregnering"], skolj: [] };
const arSyssla = (s: string | null): s is Syssla => !!s && Object.hasOwn(saker, s);

/** Steget där man ska vänta tio minuter. Då håller vi klockan. */
const vanta: Partial<Record<Syssla, 1 | 2 | 3>> = { kram: 3 };
const VANTETID = 10 * 60_000;

/** Skovård. Materialet avgör vad skon behöver, och guiden har alltid tre steg. */
export function Vardguide({ varor }: { varor: Vardvara[] }) {
  const t = useTranslations("skovard");
  const m = useTranslations("material");
  const h = useTranslations("hyllan");
  const adress = useAdress();
  const onskad = adress.get("gor"), av = adress.get("material");
  const klient = useArKlient();
  const { hylla } = useKund();
  const [material, sattMaterial] = useState<Vardmaterial>(arVardmaterial(av) ? av : onskad === "borste" ? "mocka" : onskad === "skolj" ? "gummi" : "lader");
  const [val, sattVal] = useState<Syssla | null>(arSyssla(onskad) ? onskad : null);
  const sysla = sysslaFor(material, val);
  const visaGuide = (v: Syssla, sak?: string) => { if (arVardmaterial(sak)) sattMaterial(sak); sattVal(v); document.getElementById("guide")?.scrollIntoView(); };
  const nu = idag();
  const vantar = klient ? hylla.flatMap((s) => { const v = behover(somPar(s), nu); return v ? [{ s, v }] : []; }) : [];
  const visa = saker[sysla].flatMap((x) => varor.find((v) => v.handle === x && v.material.includes(material)) ?? []);
  return (
    <>
      {vantar.length > 0 && (
        <section className={css.hog}>
          <h2 className="mellan">{t("dinaRubrik")}</h2>
          <ul className={css.lista}>
            {vantar.map(({ s, v }) => (
              <li key={s.id}>
                <span><span className="stark">{s.namn}</span><br /><span className="tyst">{h(`vard.${v}`)}</span></span>
                <span className={css.rad}>
                  <button type="button" className="textknapp" onClick={() => visaGuide(v, s.material)}>{h("seHur")}</button>
                  <button type="button" className="knapp knapp-ram" onClick={() => andraHyllsko(s.id, { vardad: nu })}>{h("skott")}</button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section id="guide" className={egen.val}>
        <fieldset className="falt">
          <legend className="etikett">{t("material")}</legend>
          <div className={css.val}>{vardmaterial.map((x) => <button key={x} type="button" aria-pressed={x === material} onClick={() => sattMaterial(x)}>{m(x)}</button>)}</div>
        </fieldset>
        {syslor[material].length > 1 && (
          <fieldset className="falt">
            <legend className="etikett">{t("vad")}</legend>
            <div className={css.val}>{syslor[material].map((x) => <button key={x} type="button" aria-pressed={x === sysla} onClick={() => sattVal(x)}>{t(`syssla.${x}`)}</button>)}</div>
          </fieldset>
        )}
      </section>
      <section aria-live="polite" className={css.hog}>
        <h2 className="rubrik">{t(`guide.${sysla}.rubrik`)}</h2>
        <Stegen key={`${material}${sysla}`} sysla={sysla} material={material} byt={visaGuide} />
        <p className="tyst">{t(`guide.${sysla}.nar`)}</p>
      </section>
      <Vardval key={`${material}${sysla}`} varor={visa} />
      <Laga visaGuide={visaGuide} />
    </>
  );
}

/** De tre stegen, att bocka av ett i taget. När alla är klara noteras det på hyllan. */
function Stegen({ sysla, material, byt }: { sysla: Syssla; material: Vardmaterial; byt: (s: Syssla, material?: string) => void }) {
  const t = useTranslations("skovard");
  const klient = useArKlient();
  const { hylla } = useKund();
  const [klara, sattKlara] = useState<number[]>([]);
  /* Det som stod förut, om någon trycker på fel skor och vill ångra. */
  const [forut, sattForut] = useState<Record<string, string | null>>({});
  const nu = idag();
  const alla = klara.length === 3;
  const hemma = (klient ? hylla.filter((s) => !s.paVag) : []).map((s) => ({ s, v: behover(somPar(s), nu) }));
  const mina = hemma.filter(({ s, v }) => raknasSomVard(sysla, v) || s.vardad === nu).map(({ s }) => s).sort((a, b) => Number(b.material === material) - Number(a.material === material));
  const tvatt = sysla === "rengoring" || sysla === "skolj";
  const kvar = tvatt ? [] : hemma.flatMap(({ s, v }) => (v && !raknasSomVard(sysla, v) ? [{ s, v }] : []));
  return (
    <>
      <ol className={egen.steg}>
        {([1, 2, 3] as const).map((n) => (
          <li key={n} data-klar={klara.includes(n) || undefined}>
            <span className={egen.nr} aria-hidden="true">{n}</span>
            <div className={egen.gor}>
              <p className="ingress">{t(`guide.${sysla}.${n}`)}</p>
              {vanta[sysla] === n && <Klocka />}
              <button type="button" className="knapp knapp-ram" aria-pressed={klara.includes(n)} aria-label={t("klarSteg", { nr: n })} onClick={() => sattKlara((k) => (k.includes(n) ? k.filter((x) => x !== n) : [...k, n]))}>{t("klar")}</button>
            </div>
          </li>
        ))}
      </ol>
      {alla && (
        <div className={egen.fardig} role="status">
          <h3 className="mellan">{t(sysla === "skolj" ? "renaGummi" : sysla === "rengoring" ? "rena" : mina.length ? "fardig" : "braJobbat")}</h3>
          {sysla === "skolj" ? null : sysla === "rengoring" ? <button type="button" className="knapp knapp-ram" onClick={() => byt("impregnering")}>{t("visaHur")}</button> : mina.length > 0 ? (
            <>
              <p>{t("fardigText")}</p>
              <div className={css.val} role="group" aria-label={t("fardig")}>{mina.map((s) => <button key={s.id} type="button" aria-pressed={s.vardad === nu} onClick={() => { if (s.vardad !== nu) sattForut((f) => ({ ...f, [s.id]: s.vardad })); andraHyllsko(s.id, { vardad: s.vardad === nu ? (forut[s.id] ?? null) : nu }); }}>{s.namn}{s.vardad === nu && `. ${t("noterad")}`}</button>)}</div>
            </>
          ) : kvar.length === 0 && <p>{t("ingaHyllan")} <Link href="/skohyllan">{t("tillHyllan")}</Link></p>}
          {kvar.map(({ s, v }) => <p key={s.id}>{t(`aterstar.${v}`, { namn: s.namn })} <button type="button" className="textknapp" onClick={() => byt(v, s.material)}>{t("visaHur")}</button></p>)}
          <button type="button" className="textknapp" onClick={() => sattKlara([])}>{t("borjaOm")}</button>
        </div>
      )}
    </>
  );
}

/** Tio minuter. Räknar mot klockslaget, så den stämmer även om telefonen har varit släckt. */
function Klocka() {
  const t = useTranslations("skovard");
  const [slut, sattSlut] = useState<number | null>(null);
  const [nu, sattNu] = useState(0);
  useEffect(() => {
    if (slut === null) return;
    const id = setInterval(() => sattNu(Date.now()), 500);
    return () => clearInterval(id);
  }, [slut]);
  const kvar = slut === null ? 0 : Math.max(0, slut - nu);
  const ute = slut !== null && kvar === 0;
  useEffect(() => { if (ute) navigator.vibrate?.([200, 120, 200]); }, [ute]);
  const sekunder = Math.ceil(kvar / 1000);
  if (slut === null) return <button type="button" className="textknapp" onClick={() => { sattNu(Date.now()); sattSlut(Date.now() + VANTETID); }}>{t("starta")}</button>;
  return (
    <div className={egen.klocka}>
      {ute ? <p className="stark" role="status">{t("tidUte")}</p> : <p className="stark" role="timer">{t("kvar", { tid: `${Math.floor(sekunder / 60)}:${String(sekunder % 60).padStart(2, "0")}` })}</p>}
      <button type="button" className="textknapp" onClick={() => sattSlut(null)}>{t(ute ? "borjaOm" : "stoppa")}</button>
    </div>
  );
}
