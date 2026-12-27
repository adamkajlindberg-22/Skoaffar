"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Ruta } from "@/komponenter/Ruta";
import { andraHyllsko, type Hyllsko } from "@/lib/kund";
import css from "./LaggTill.module.css";

const siffror = (s: string) => Number(s.replace(/[^\d]/g, ""));

/** Rätta namn, pris och antal gånger i efterhand. */
export function AndraSko({ sko, oppen, stang }: { sko: Hyllsko; oppen: boolean; stang: () => void }) {
  const t = useTranslations("hyllan");
  return <Ruta oppen={oppen} stang={stang} rubrik={t("andraRubrik", { namn: sko.namn })}><Falten sko={sko} stang={stang} /></Ruta>;
}

function Falten({ sko, stang }: { sko: Hyllsko; stang: () => void }) {
  const t = useTranslations("hyllan");
  const [namn, sattNamn] = useState(sko.namn);
  const [pris, sattPris] = useState(sko.pris === null ? "" : String(sko.pris));
  const [forut, sattForut] = useState(String(sko.forut || ""));
  const [fel, sattFel] = useState(false);
  return (
    <form className={css.form} noValidate onSubmit={(e) => {
      e.preventDefault();
      if (!namn.trim()) return sattFel(true);
      andraHyllsko(sko.id, { namn: namn.trim(), pris: siffror(pris) ? Math.min(siffror(pris), 99_999) : null, forut: Math.min(siffror(forut), 5000) });
      stang();
    }}>
      <div className="falt">
        <label htmlFor="anamn">{t("namn")}</label>
        <input id="anamn" className="inmatning" value={namn} maxLength={40} aria-invalid={fel} aria-describedby={fel ? "anamnfel" : undefined} onChange={(e) => { sattNamn(e.target.value); sattFel(false); }} />
        {fel && <p id="anamnfel" className="fel" role="alert">{t("namnFel")}</p>}
      </div>
      <div className={css.tva}>
        <div className="falt"><label htmlFor="aforut">{t("gangerForut")}</label><input id="aforut" className="inmatning" inputMode="numeric" value={forut} onChange={(e) => sattForut(e.target.value)} /></div>
        <div className="falt"><label htmlFor="apris">{t("pris")}</label><input id="apris" className="inmatning" inputMode="numeric" value={pris} onChange={(e) => sattPris(e.target.value)} /></div>
      </div>
      <button type="submit" className="knapp knapp-full">{t("andraSpara")}</button>
    </form>
  );
}
