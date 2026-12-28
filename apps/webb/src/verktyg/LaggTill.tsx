"use client";

import type { Fargnyckel, Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";
import { Ruta } from "@/komponenter/Ruta";
import { franButik, krympFoto, sorter, tolkaStorlek, type Sort } from "@/lib/hylla";
import { laggPaHyllan } from "@/lib/kund";
import { Vaderval } from "./Vaderval";
import css from "./LaggTill.module.css";
import v from "./Verktyg.module.css";

interface Props { skor: Sko[]; oppen: boolean; stang: () => void; klar: (id: string) => void }

/** Ställ en sko på hyllan: en ur butiken eller en man redan äger. */
export function LaggTill({ skor, oppen, stang, klar }: Props) {
  const t = useTranslations("hyllan");
  const [egen, sattEgen] = useState(true);
  return (
    <Ruta oppen={oppen} stang={stang} rubrik={t("laggTill")}>
      <div className={v.val} role="group" aria-label={t("laggTill")}>
        <button type="button" aria-pressed={egen} onClick={() => sattEgen(true)}>{t("egen")}</button>
        <button type="button" aria-pressed={!egen} onClick={() => sattEgen(false)}>{t("fran")}</button>
      </div>
      {egen ? <Egen klar={klar} /> : (
        <ul className={css.skor}>
          {skor.map((s) => (
            <li key={s.handle}>
              <button type="button" onClick={() => klar(laggPaHyllan(franButik(s)))}>
                <span><Image src={s.bilder.kort} alt="" fill sizes="200px" quality={86} /></span>{s.namn}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Ruta>
  );
}

function Egen({ klar }: { klar: (id: string) => void }) {
  const t = useTranslations("hyllan");
  const alla = useTranslations();
  const [namn, sattNamn] = useState("");
  const [sort, sattSort] = useState<Sort>("sneaker");
  const [farg, sattFarg] = useState<Fargnyckel>("konjak");
  const [material, sattMaterial] = useState("lader");
  const [storlek, sattStorlek] = useState("");
  const [pris, sattPris] = useState("");
  const [ganger, sattGanger] = useState("");
  const [foto, sattFoto] = useState<string | null>(null);
  const [fel, sattFel] = useState({ namn: false, foto: false, vader: false });
  const [vader, sattVader] = useState<string[]>([]);
  const foton = sorter[sort].foto as Partial<Record<Fargnyckel, string>>;
  const farger = Object.keys(foton) as Fargnyckel[];
  const vald = foton[farg] ? farg : farger[0]!;
  const tal = (s: string) => { const n = Number(s.replace(/[^\d]/g, "")); return n > 0 ? Math.min(n, 99_999) : null; };
  return (
    <form className={css.form} noValidate onSubmit={(e) => {
      e.preventDefault();
      /* Allt som saknas sägs på en gång. */
      const saknas = { namn: !namn.trim(), vader: !vader.length };
      if (saknas.namn || saknas.vader) { sattFel({ ...saknas, foto: false }); if (saknas.namn) document.getElementById("hnamn")?.focus(); return; }
      klar(laggPaHyllan({ namn: namn.trim(), eu: tolkaStorlek(storlek), bild: foto ?? `/bilder/${foton[vald]}-fri.webp`, form: foto ? null : sorter[sort].form, underlag: sorter[sort].gar.filter((u) => u !== "sno" || vader.includes("minusgrader")), material, pris: tal(pris), forut: Math.min(tal(ganger) ?? 0, 5000), vader }));
    }}>
      <p className="liten tyst">{t("behovs")}</p>
      <div className="falt">
        <label htmlFor="hnamn">{t("namn")}</label>
        <input id="hnamn" className="inmatning" value={namn} maxLength={40} placeholder={t("namnExempel")} aria-invalid={fel.namn} aria-describedby={fel.namn ? "hnamnfel" : undefined} onChange={(e) => { sattNamn(e.target.value); sattFel((f) => ({ ...f, namn: false })); }} />
        {fel.namn && <p id="hnamnfel" className="fel" role="alert">{t("namnFel")}</p>}
      </div>
      <fieldset className="falt">
        <legend className="etikett">{t("typ")}</legend>
        <div className={v.val}>{(Object.keys(sorter) as Sort[]).map((s) => <button key={s} type="button" aria-pressed={s === sort} onClick={() => sattSort(s)}>{alla(`skotyp.${s}`)}</button>)}</div>
      </fieldset>
      {!foto && (
        <fieldset className="falt">
          <legend className="etikett">{t("farg")}</legend>
          <div className={css.farger}>{farger.map((f) => <button key={f} type="button" aria-pressed={f === vald} onClick={() => sattFarg(f)}><Image src={`/bilder/${foton[f]}-fri.webp`} alt="" width={140} height={64} sizes="140px" /><span>{alla(`farg.${f}`)}</span></button>)}</div>
        </fieldset>
      )}
      <div className="falt">
        <label htmlFor="hfoto">{t("foto")}</label>
        <div className={v.rad}>
          {/* eslint-disable-next-line @next/next/no-img-element -- fotot finns bara i den här webbläsaren */}
          {foto && <img src={foto} alt="" className={css.foto} />}
          <label className="knapp knapp-ram">{t(foto ? "bytFoto" : "fotoVal")}
            <input id="hfoto" type="file" accept="image/*" className="dold" onChange={async (e) => {
              const fil = e.target.files?.[0];
              if (!fil) return;
              try { sattFoto(await krympFoto(fil)); sattFel((f) => ({ ...f, foto: false })); } catch { sattFel((f) => ({ ...f, foto: true })); }
            }} />
          </label>
        </div>
        {fel.foto ? <p className="fel" role="alert">{t("fotoFel")}</p> : <p className="liten tyst">{t("fotoHjalp")}</p>}
      </div>
      <div className="falt">
        <label htmlFor="hmat">{t("material")}</label>
        <select id="hmat" className="inmatning" value={material} onChange={(e) => sattMaterial(e.target.value)}>{(["lader", "mocka", "textil", "gummi", "annat"] as const).map((m) => <option key={m} value={m}>{alla(`material.${m}`)}</option>)}</select>
      </div>
      <Vaderval valda={vader} satt={(x) => { sattVader(x); sattFel((f) => ({ ...f, vader: false })); }} fel={fel.vader} />
      <div className="falt"><label htmlFor="hstorlek">{t("storlekFalt")}</label><input id="hstorlek" className="inmatning" inputMode="decimal" value={storlek} maxLength={5} aria-describedby="hstorlekh" onChange={(e) => sattStorlek(e.target.value)} /><p id="hstorlekh" className="liten tyst">{t("storlekHjalp")}</p></div>
      <div className={css.tva}>
        <div className="falt"><label htmlFor="hgang">{t("ganger")}</label><input id="hgang" className="inmatning" inputMode="numeric" value={ganger} onChange={(e) => sattGanger(e.target.value)} /></div>
        <div className="falt"><label htmlFor="hpris">{t("pris")}</label><input id="hpris" className="inmatning" inputMode="numeric" value={pris} aria-describedby="hprish" onChange={(e) => sattPris(e.target.value)} /></div>
      </div>
      <p id="hprish" className="liten tyst">{t("prisHjalp")}</p>
      <button type="submit" className="knapp knapp-full">{t("staller")}</button>
    </form>
  );
}
