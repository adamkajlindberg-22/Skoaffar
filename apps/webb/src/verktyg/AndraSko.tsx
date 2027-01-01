"use client";

import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Ruta } from "@/komponenter/Ruta";
import { innermatt, tolkaGanger, tolkaPris, tolkaStorlek, underlagFor } from "@/lib/hylla";
import { skrivTal } from "@/lib/form";
import { andraHyllsko, idag, type Hyllsko } from "@/lib/kund";
import { Vaderval } from "./Vaderval";
import css from "./LaggTill.module.css";

interface Props { sko: Hyllsko; /** Skon i butiken, om den kommer därifrån. */ vara?: Sko; stang: () => void }

/** Rätta namn, storlek, pris och antal gånger i efterhand. */
export function AndraSko({ oppen, ...p }: Props & { oppen: boolean }) {
  const t = useTranslations("hyllan");
  return <Ruta oppen={oppen} stang={p.stang} rubrik={t("andraRubrik", { namn: p.sko.namn })}><Falten {...p} /></Ruta>;
}

function Falten({ sko, vara, stang }: Props) {
  const t = useTranslations("hyllan");
  const sprak = useLocale();
  /* Står det i butiken vad skon tål behöver kunden inte svara på det. */
  const fragar = !vara?.vader.length;
  const [namn, sattNamn] = useState(sko.namn);
  const [storlek, sattStorlek] = useState(sko.eu === null ? "" : skrivTal(sko.eu, sprak));
  const [pris, sattPris] = useState(sko.pris === null ? "" : String(Math.round(sko.pris)));
  const [forut, sattForut] = useState(String(sko.forut || ""));
  const [vader, sattVader] = useState<string[]>(sko.vader);
  const [kom, sattKom] = useState(sko.kom ?? "");
  const [provat, sattProvat] = useState(false);
  const matt = tolkaStorlek(storlek), kronor = tolkaPris(pris), ganger = tolkaGanger(forut);
  const fel = provat && !namn.trim();
  return (
    <form className={css.form} noValidate onSubmit={(e) => {
      e.preventDefault();
      sattProvat(true);
      const falt = !namn.trim() ? "anamn" : !matt.ok ? "astorlek" : !ganger.ok ? "aforut" : !kronor.ok ? "apris" : null;
      if (falt) return document.getElementById(falt)?.focus();
      if (!matt.ok || !kronor.ok || !ganger.ok || (fragar && !vader.length)) return;
      const { eu } = matt;
      andraHyllsko(sko.id, { namn: namn.trim(), eu, inre: vara ? innermatt(vara, eu) : eu === sko.eu ? (sko.inre ?? null) : null, pris: kronor.kronor, forut: ganger.antal, ...(vara && !sko.paVag && { kom: kom && kom <= idag() ? kom : null }), ...(fragar && { vader, ...(!sko.underlag.length || !vara ? { underlag: underlagFor({ ...sko, vader }) } : {}) }) });
      stang();
    }}>
      <div className="falt">
        <label htmlFor="anamn">{t("namn")}</label>
        <input id="anamn" className="inmatning" value={namn} maxLength={40} aria-invalid={fel} aria-describedby={fel ? "anamnfel" : undefined} onChange={(e) => sattNamn(e.target.value)} />
        {fel && <p id="anamnfel" className="fel" role="alert">{t("namnFel")}</p>}
      </div>
      <div className="falt"><label htmlFor="astorlek">{t("storlekFalt")}</label><input id="astorlek" className="inmatning" inputMode="decimal" value={storlek} maxLength={8} aria-invalid={provat && !matt.ok} aria-describedby="astorlekfel" onChange={(e) => sattStorlek(e.target.value)} /><p id="astorlekfel" className="fel" role="alert">{provat && !matt.ok && t("storlekFel")}</p></div>
      <div className={css.tva}>
        <div className="falt"><label htmlFor="aforut">{t("gangerForut")}</label><input id="aforut" className="inmatning" inputMode="numeric" value={forut} aria-invalid={provat && !ganger.ok} aria-describedby="atalfel" onChange={(e) => sattForut(e.target.value)} /></div>
        <div className="falt"><label htmlFor="apris">{t("pris")}</label><input id="apris" className="inmatning" inputMode="numeric" value={pris} aria-invalid={provat && !kronor.ok} aria-describedby="atalfel" onChange={(e) => sattPris(e.target.value)} /></div>
      </div>
      <p id="atalfel" className="fel" role="alert">{provat && (!ganger.ok ? t("gangerFel") : !kronor.ok && t("prisFel"))}</p>
      {vara && !sko.paVag && <div className="falt"><label htmlFor="akom">{t("kom")}</label><input id="akom" type="date" className="inmatning" value={kom} max={idag()} aria-describedby="akomhjalp" onChange={(e) => sattKom(e.target.value)} /><p id="akomhjalp" className="liten tyst">{t("komHjalp")}</p></div>}
      {fragar && <Vaderval valda={vader} satt={sattVader} fel={!vader.length} />}
      <button type="submit" className="knapp knapp-full">{t("andraSpara")}</button>
    </form>
  );
}
