"use client";

import { useTranslations } from "next-intl";
import css from "@/text/Text.module.css";

export default function Fel({ reset }: { reset: () => void }) {
  const t = useTranslations("gemensamt");
  return (
    <div className={`innehall ${css.sida}`}>
      <div className={css.topp} role="alert"><h1 className="rubrik">{t("trassel")}</h1><p className="ingress">{t("trasselText")}</p></div>
      <div className={css.vidare}><button type="button" className="knapp" onClick={reset}>{t("forsokIgen")}</button></div>
    </div>
  );
}
