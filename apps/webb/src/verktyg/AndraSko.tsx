"use client";

import type { Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Ruta } from "@/komponenter/Ruta";
import { gar, innermatt, tolkaStorlek } from "@/lib/hylla";
import { andraHyllsko, idag, type Hyllsko } from "@/lib/kund";
import { Vaderval } from "./Vaderval";
import css from "./LaggTill.module.css";

const siffror = (s: string) => Number(s.replace(/[^\d]/g, ""));

interface Props { sko: Hyllsko; /** Skon i butiken, om den kommer därifrån. */ vara?: Sko; stang: () => void }

/** Rätta namn, storlek, pris och antal gånger i efterhand. */
export function AndraSko({ oppen, ...p }: Props & { oppen: boolean }) {
  const t = useTranslations("hyllan");
  return <Ruta oppen={oppen} stang={p.stang} rubrik={t("andraRubrik", { namn: p.sko.namn })}><Falten {...p} /></Ruta>;
}

function Falten({ sko, vara, stang }: Props) {
  const t = useTranslations("hyllan");
  /* Står det i butiken vad skon tål behöver kunden inte svara på det. */
  const fragar = !vara?.vader.length;
  const [namn, sattNamn] = useState(sko.namn);
  const [storlek, sattStorlek] = useState(sko.eu === null ? "" : String(sko.eu).replace(".", ","));
  const [pris, sattPris] = useState(sko.pris === null ? "" : String(sko.pris));
  const [forut, sattForut] = useState(String(sko.forut || ""));
  const [vader, sattVader] = useState<string[]>(sko.vader);
  const [kom, sattKom] = useState(sko.kom ?? "");
  const [fel, sattFel] = useState(false);
  return (
    <form className={css.form} noValidate onSubmit={(e) => {
      e.preventDefault();
      if (!namn.trim()) return sattFel(true);
      if (fragar && !vader.length) return;
      const eu = tolkaStorlek(storlek);
      andraHyllsko(sko.id, { namn: namn.trim(), eu, inre: vara ? innermatt(vara, eu) : null, pris: siffror(pris) ? Math.min(siffror(pris), 99_999) : null, forut: Math.min(siffror(forut), 5000), ...(vara && !sko.paVag && { kom: kom && kom <= idag() ? kom : null }), ...(fragar && { vader, ...(!sko.underlag.length || !vara ? { underlag: gar(sko.form, vader) } : {}) }) });
      stang();
    }}>
      <div className="falt">
        <label htmlFor="anamn">{t("namn")}</label>
        <input id="anamn" className="inmatning" value={namn} maxLength={40} aria-invalid={fel} aria-describedby={fel ? "anamnfel" : undefined} onChange={(e) => { sattNamn(e.target.value); sattFel(false); }} />
        {fel && <p id="anamnfel" className="fel" role="alert">{t("namnFel")}</p>}
      </div>
      <div className="falt"><label htmlFor="astorlek">{t("storlekFalt")}</label><input id="astorlek" className="inmatning" inputMode="decimal" value={storlek} maxLength={5} onChange={(e) => sattStorlek(e.target.value)} /></div>
      <div className={css.tva}>
        <div className="falt"><label htmlFor="aforut">{t("gangerForut")}</label><input id="aforut" className="inmatning" inputMode="numeric" value={forut} onChange={(e) => sattForut(e.target.value)} /></div>
        <div className="falt"><label htmlFor="apris">{t("pris")}</label><input id="apris" className="inmatning" inputMode="numeric" value={pris} onChange={(e) => sattPris(e.target.value)} /></div>
      </div>
      {vara && !sko.paVag && <div className="falt"><label htmlFor="akom">{t("kom")}</label><input id="akom" type="date" className="inmatning" value={kom} max={idag()} aria-describedby="akomhjalp" onChange={(e) => sattKom(e.target.value)} /><p id="akomhjalp" className="liten tyst">{t("komHjalp")}</p></div>}
      {fragar && <Vaderval valda={vader} satt={sattVader} fel={!vader.length} />}
      <button type="submit" className="knapp knapp-full">{t("andraSpara")}</button>
    </form>
  );
}
