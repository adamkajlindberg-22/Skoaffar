"use client";

import { behover, type Vard } from "@kardua/passform";
import type { Materialnyckel, Vardvara } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Vardval } from "@/butik/Under";
import { somPar } from "@/lib/hylla";
import { andraHyllsko, idag, useKund } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import css from "./Verktyg.module.css";
import egen from "./Vardguide.module.css";

type Sysla = Vard | "rengoring";
type Material = Extract<Materialnyckel, "lader" | "mocka" | "textil">;
const syslor: Record<Material, Sysla[]> = { lader: ["kram", "impregnering", "rengoring"], mocka: ["borste", "impregnering"], textil: ["rengoring", "impregnering"] };
/** Det man behöver till varje syssla, viktigast först. */
const saker: Record<Sysla, string[]> = { kram: ["kram", "borste"], impregnering: ["impregnering", "borste"], borste: ["borste", "impregnering"], rengoring: ["rengoring", "impregnering"] };
const arSysla = (s: string | null): s is Sysla => !!s && s in saker;

/** Skovård. Materialet avgör vad skon behöver, och guiden har alltid tre steg. */
export function Vardguide({ varor }: { varor: Vardvara[] }) {
  const t = useTranslations("skovard");
  const m = useTranslations("material");
  const h = useTranslations("hyllan");
  const onskad = useSearchParams().get("gor");
  const klient = useArKlient();
  const { hylla } = useKund();
  const [material, sattMaterial] = useState<Material>(onskad === "borste" ? "mocka" : "lader");
  const [val, sattVal] = useState<Sysla | null>(arSysla(onskad) ? onskad : null);
  const sysla = val && syslor[material].includes(val) ? val : syslor[material][0]!;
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
                  <button type="button" className="textknapp" onClick={() => { if (s.material in syslor) sattMaterial(s.material as Material); sattVal(v); document.getElementById("guide")?.scrollIntoView(); }}>{h("seHur")}</button>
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
          <div className={css.val}>{(Object.keys(syslor) as Material[]).map((x) => <button key={x} type="button" aria-pressed={x === material} onClick={() => sattMaterial(x)}>{m(x)}</button>)}</div>
        </fieldset>
        <fieldset className="falt">
          <legend className="etikett">{t("vad")}</legend>
          <div className={css.val}>{syslor[material].map((x) => <button key={x} type="button" aria-pressed={x === sysla} onClick={() => sattVal(x)}>{t(`syssla.${x}`)}</button>)}</div>
        </fieldset>
      </section>
      <section aria-live="polite" className={css.hog}>
        <h2 className="rubrik">{t(`guide.${sysla}.rubrik`)}</h2>
        <ol className={egen.steg}>{([1, 2, 3] as const).map((n) => <li key={n}><span className={egen.nr} aria-hidden="true">{n}</span><p className="ingress">{t(`guide.${sysla}.${n}`)}</p></li>)}</ol>
        <p className="tyst">{t(`guide.${sysla}.nar`)}</p>
      </section>
      <Vardval key={`${material}${sysla}`} varor={visa} />
    </>
  );
}
