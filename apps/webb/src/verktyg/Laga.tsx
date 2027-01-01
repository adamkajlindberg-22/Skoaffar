"use client";

import { gangerForLagning, kostnadPerGang, skadegrupper, skador, vidareFran, type Skada, type Syssla, type Vardmaterial } from "@kardua/passform";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useAdress } from "@/lib/adress";
import { visaPris } from "@/lib/form";
import { somPar, tolkaPris } from "@/lib/hylla";
import { useKund } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import css from "./Verktyg.module.css";
import egen from "./Vardguide.module.css";

const grupper = Object.entries(skadegrupper) as [keyof typeof skadegrupper, readonly Skada[]][];

/** Laga. Vad som går att rädda, vem som gör det, och om det är värt pengarna. */
export function Laga({ visaGuide }: { visaGuide: (s: Syssla, material: Vardmaterial) => void }) {
  const t = useTranslations("laga");
  const p = useTranslations("hyllan");
  const sprak = useLocale();
  const klient = useArKlient();
  const har = useRef<HTMLElement>(null);
  const visa = useAdress().get("visa");
  /* Sidbytet ställer sidan överst först. Därefter går vi hit. */
  useEffect(() => { if (visa !== "laga") return; const id = setTimeout(() => har.current?.scrollIntoView(), 60); return () => clearTimeout(id); }, [visa]);
  const { hylla } = useKund();
  const [skada, sattSkada] = useState<Skada>("klack");
  const grupp = grupper.find(([, alla]) => alla.includes(skada))![0];
  const vidare = vidareFran[skada];
  const [text, sattText] = useState("");
  const [vald, sattVald] = useState<string | null>(null);
  const mina = klient ? hylla.filter((s) => !s.paVag) : [];
  const sko = mina.find((s) => s.id === vald) ?? mina.find((s) => kostnadPerGang(somPar(s)) !== null) ?? mina[0];
  const pris = tolkaPris(text);
  const ganger = sko && pris.ok && pris.kronor ? gangerForLagning(pris.kronor, somPar(sko)) : null;
  const perGang = sko ? kostnadPerGang(somPar(sko)) : null;
  return (
    <section id="laga" ref={har} className={egen.laga}>
      <div className={css.hog}>
        <h2 className="rubrik">{t("rubrik")}</h2>
        <p className="ingress">{t("ingress")}</p>
        <fieldset className="falt">
          <legend className="etikett">{t("var")}</legend>
          <div className={css.val}>{grupper.map(([g, alla]) => <button key={g} type="button" aria-pressed={g === grupp} onClick={() => { if (g !== grupp) sattSkada(alla[0]!); }}>{t(`grupp.${g}`)}</button>)}</div>
        </fieldset>
        <fieldset className="falt">
          <legend className="etikett">{t("vad")}</legend>
          <div className={css.val}>{skadegrupper[grupp].map((s) => <button key={s} type="button" aria-pressed={s === skada} onClick={() => sattSkada(s)}>{t(`skada.${s}.namn`)}</button>)}</div>
        </fieldset>
      </div>
      <div className={css.hog}>
        <div aria-live="polite" className={egen.dom}>
          <h3 className="mellan">{t(`dom.${skador[skada]}`)}</h3>
          <p className="ingress">{t(`skada.${skada}.gor`)}</p>
          <p>{t(`skada.${skada}.nu`)}</p>
          {(vidare === "halen" || vidare === "framfot") && <Link href={{ pathname: "/snorningen", query: { var: vidare } }}>{t(vidare)}</Link>}
          {(vidare === "kram" || vidare === "skolj") && <button type="button" className="textknapp" onClick={() => visaGuide(vidare, vidare === "skolj" ? "gummi" : "lader")}>{t(vidare)}</button>}
        </div>
        {sko && skador[skada] !== "sjalv" && (
          <div className={egen.vart}>
            <h3 className="stark">{t("vart.rubrik")}</h3>
            <p>{t("vart.text")}</p>
            {mina.length > 1 && (
              <div className="falt">
                <label htmlFor="lagsko">{t("vart.vilka")}</label>
                <select id="lagsko" className="inmatning" value={sko.id} onChange={(e) => sattVald(e.target.value)}>{mina.map((s) => <option key={s.id} value={s.id}>{s.namn}</option>)}</select>
              </div>
            )}
            {perGang === null ? <p>{t("vart.saknas")}</p> : (
              <div className="falt">
                <label htmlFor="lagpris">{t("vart.pris")}</label>
                <input id="lagpris" className="inmatning" inputMode="numeric" autoComplete="off" maxLength={9} value={text} aria-invalid={!pris.ok} aria-describedby="lagprisfel" onChange={(e) => sattText(e.target.value)} />
                <p id="lagprisfel" className="fel" role="status">{!pris.ok && p("prisFel")}</p>
              </div>
            )}
            <p role="status" className="stark">{ganger !== null && perGang !== null && t("vart.svar", { antal: ganger, pris: visaPris({ belopp: perGang, valuta: "SEK" }, sprak) })}</p>
          </div>
        )}
      </div>
    </section>
  );
}
