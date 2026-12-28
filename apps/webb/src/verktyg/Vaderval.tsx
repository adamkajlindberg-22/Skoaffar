"use client";

import { useTranslations } from "next-intl";
import { vaderval } from "@/lib/hylla";
import v from "./Verktyg.module.css";

/** Vad ett par kunden redan har klarar. Bara kunden vet, så inget är valt från början. */
export function Vaderval({ valda, satt, fel }: { valda: readonly string[]; satt: (v: string[]) => void; fel: boolean }) {
  const t = useTranslations();
  return (
    <fieldset className="falt" aria-describedby="klararhjalp">
      <legend className="etikett">{t("hyllan.klarar")}</legend>
      <div className={v.val}>{vaderval.map((x) => <button key={x} type="button" aria-pressed={valda.includes(x)} onClick={() => satt(valda.includes(x) ? valda.filter((y) => y !== x) : [...valda, x])}>{t(`vader.${x}`)}</button>)}</div>
      <p id="klararhjalp" className={fel ? "fel" : "liten tyst"} role={fel ? "alert" : undefined}>{t(fel ? "hyllan.klararFel" : "hyllan.klararHjalp")}</p>
    </fieldset>
  );
}
