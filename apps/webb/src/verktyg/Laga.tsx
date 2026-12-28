"use client";

import { gangerForLagning, kostnadPerGang } from "@kardua/passform";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useAdress } from "@/lib/adress";
import { visaPris } from "@/lib/form";
import { somPar } from "@/lib/hylla";
import { useKund } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import css from "./Verktyg.module.css";
import egen from "./Vardguide.module.css";

/** Skadorna, och vem som kan göra något åt dem. */
const skador = { klack: "skomakare", hal: "kanske", slapp: "skomakare", som: "skomakare", halkappa: "skomakare", repa: "sjalv", salt: "sjalv", spricka: "sent" } as const;
type Skada = keyof typeof skador;

/** Laga. Vad som går att rädda, vem som gör det, och om det är värt pengarna. */
export function Laga({ krama }: { krama: () => void }) {
  const t = useTranslations("laga");
  const sprak = useLocale();
  const klient = useArKlient();
  const har = useRef<HTMLElement>(null);
  const visa = useAdress().get("visa");
  /* Sidbytet ställer sidan överst först. Därefter går vi hit. */
  useEffect(() => { if (visa !== "laga") return; const id = setTimeout(() => har.current?.scrollIntoView(), 60); return () => clearTimeout(id); }, [visa]);
  const { hylla } = useKund();
  const [skada, sattSkada] = useState<Skada>("klack");
  const [text, sattText] = useState("");
  const [vald, sattVald] = useState<string | null>(null);
  const mina = klient ? hylla.filter((s) => !s.paVag) : [];
  const sko = mina.find((s) => s.id === vald) ?? mina.find((s) => kostnadPerGang(somPar(s)) !== null) ?? mina[0];
  const pris = Number(text.replace(/[^\d]/g, ""));
  const ganger = sko ? gangerForLagning(pris, somPar(sko)) : null;
  const perGang = sko ? kostnadPerGang(somPar(sko)) : null;
  return (
    <section id="laga" ref={har} className={egen.laga}>
      <div className={css.hog}>
        <h2 className="rubrik">{t("rubrik")}</h2>
        <p className="ingress">{t("ingress")}</p>
        <fieldset className="falt">
          <legend className="etikett">{t("vad")}</legend>
          <div className={css.val}>{(Object.keys(skador) as Skada[]).map((s) => <button key={s} type="button" aria-pressed={s === skada} onClick={() => sattSkada(s)}>{t(`skada.${s}.namn`)}</button>)}</div>
        </fieldset>
      </div>
      <div className={css.hog}>
        <div aria-live="polite" className={egen.dom}>
          <h3 className="mellan">{t(`dom.${skador[skada]}`)}</h3>
          <p className="ingress">{t(`skada.${skada}.gor`)}</p>
          <p>{t(`skada.${skada}.nu`)}</p>
          {skada === "halkappa" && <Link href={{ pathname: "/snorningen", query: { var: "halen" } }}>{t("halen")}</Link>}
          {(skada === "spricka" || skada === "repa" || skada === "salt") && <button type="button" className="textknapp" onClick={krama}>{t("kram")}</button>}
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
                <input id="lagpris" className="inmatning" inputMode="numeric" autoComplete="off" maxLength={6} value={text} onChange={(e) => sattText(e.target.value)} />
              </div>
            )}
            <p role="status" className="stark">{ganger !== null && perGang !== null && t("vart.svar", { antal: ganger, pris: visaPris({ belopp: perGang, valuta: "SEK" }, sprak) })}</p>
          </div>
        )}
      </div>
    </section>
  );
}
