"use client";

import type { Fargnyckel } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useRef, useState } from "react";
import { Ruta } from "@/komponenter/Ruta";
import { useFotoval } from "@/lib/fotoval";
import { franButik, sorter, tolkaGanger, tolkaPris, tolkaStorlek, type Sort } from "@/lib/hylla";
import type { Skorna } from "@/lib/katalog";
import { laggPaHyllan } from "@/lib/kund";
import { Skolista } from "./Skolista";
import { Vaderval } from "./Vaderval";
import css from "./LaggTill.module.css";
import v from "./Verktyg.module.css";

interface Props extends Skorna { oppen: boolean; stang: () => void; klar: (id: string) => void }

/** Ställ en sko på hyllan: en ur butiken eller en man redan äger. */
export function LaggTill({ oppen, stang, klar, ...skorna }: Props) {
  const t = useTranslations("hyllan");
  const [egen, sattEgen] = useState(true);
  return (
    <Ruta oppen={oppen} stang={stang} rubrik={t("laggTill")}>
      <div className={v.val} role="group" aria-label={t("laggTill")}>
        <button type="button" aria-pressed={egen} onClick={() => sattEgen(true)}>{t("egen")}</button>
        <button type="button" aria-pressed={!egen} onClick={() => sattEgen(false)}>{t("fran")}</button>
      </div>
      {egen ? <Egen klar={klar} /> : (
        <div className={css.skor}><Skolista {...skorna} valj={(s) => klar(laggPaHyllan(franButik(s)))} /></div>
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
  const [provat, sattProvat] = useState(false);
  const fotoval = useFotoval();
  const sparar = useRef(false);
  const matt = tolkaStorlek(storlek), kronor = tolkaPris(pris), burna = tolkaGanger(ganger);
  return (
    <form className={css.form} noValidate onSubmit={(e) => {
      e.preventDefault();
      /* Allt som saknas sägs på en gång. */
      sattProvat(true);
      const saknas = { namn: !namn.trim(), vader: !vader.length };
      if (saknas.namn || saknas.vader) { sattFel({ ...saknas, foto: false }); if (saknas.namn) document.getElementById("hnamn")?.focus(); return; }
      if (!matt.ok || !kronor.ok || !burna.ok) { document.getElementById(!matt.ok ? "hstorlek" : !burna.ok ? "hgang" : "hpris")?.focus(); return; }
      if (sparar.current) return;
      sparar.current = true;
      void fotoval.invanta(foto).then((fotot) => {
        sparar.current = false;
        if (fotot === undefined) return;
        klar(laggPaHyllan({ namn: namn.trim(), eu: matt.eu, bild: fotot ?? `/bilder/${foton[vald]}-fri.webp`, form: fotot ? null : sorter[sort].form, typ: sort, farg: fotot ? null : vald, underlag: sorter[sort].gar.filter((u) => u !== "sno" || vader.includes("minusgrader")), material, pris: kronor.kronor, forut: burna.antal, vader }));
      });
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
              try { const klart = await fotoval.gorKlart(fil); if (klart) { sattFoto(klart); sattFel((f) => ({ ...f, foto: false })); } } catch { sattFel((f) => ({ ...f, foto: true })); }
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
      <div className="falt"><label htmlFor="hstorlek">{t("storlekFalt")}</label><input id="hstorlek" className="inmatning" inputMode="decimal" value={storlek} maxLength={8} aria-invalid={provat && !matt.ok} aria-describedby="hstorlekh" onChange={(e) => sattStorlek(e.target.value)} />{provat && !matt.ok ? <p id="hstorlekh" className="fel" role="alert">{t("storlekFel")}</p> : <p id="hstorlekh" className="liten tyst">{t("storlekHjalp")}</p>}</div>
      <div className={css.tva}>
        <div className="falt"><label htmlFor="hgang">{t("ganger")}</label><input id="hgang" className="inmatning" inputMode="numeric" value={ganger} aria-invalid={provat && !burna.ok} aria-describedby="hprish" onChange={(e) => sattGanger(e.target.value)} /></div>
        <div className="falt"><label htmlFor="hpris">{t("pris")}</label><input id="hpris" className="inmatning" inputMode="numeric" value={pris} aria-invalid={provat && !kronor.ok} aria-describedby="hprish" onChange={(e) => sattPris(e.target.value)} /></div>
      </div>
      {provat && (!burna.ok || !kronor.ok) ? <p id="hprish" className="fel" role="alert">{t(!burna.ok ? "gangerFel" : "prisFel")}</p> : <p id="hprish" className="liten tyst">{t("prisHjalp")}</p>}
      <button type="submit" className="knapp knapp-full">{t("staller")}</button>
    </form>
  );
}
