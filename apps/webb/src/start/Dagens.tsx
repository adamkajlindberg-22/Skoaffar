"use client";

import { dagensPar } from "@kardua/passform";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Slinga } from "@/komponenter/Slinga";
import { Vaderstaplar } from "@/komponenter/Vaderstaplar";
import { useKund } from "@/lib/kund";
import { arStad } from "@/lib/stader";
import { exempeldag, useVader } from "@/lib/vader";
import css from "./Dagens.module.css";

/** Scen 5. Dagens väder och ett par ur kundens egen hylla. */
export function Dagens({ bild }: { bild: ReactNode }) {
  const t = useTranslations();
  const { stad, hylla } = useKund();
  const vader = useVader(arStad(stad) ? stad : null);
  const klart = vader.lage === "klart" ? vader : null;
  const par = klart && dagensPar(hylla, klart.dagen.lage, klart.dag);
  const lage = klart?.dagen.lage ?? "regn";
  const fran = klart ? klart.dagen.fran : 12;
  const dagen = fran !== null && fran > 8 ? t(`dagens.${lage === "minusgrader" ? "snoFran" : lage === "slask" ? "slaskFran" : "regnFran"}`, { tid: t(`dagens.klockan.${fran}` as "dagens.klockan.12") }) : t(`dagens.idag.${lage}`);
  const rad = par ? t("dagens.ta", { sko: par.namn }) : t(`dagens.tips.${lage}`);
  return (
    <section className={css.scen}>
      <Slinga namn="regn" bild={bild} className={css.bild} />
      <div className={css.text}>
        <h2 className="rubrik">{dagen} {rad}</h2>
        <p className="ingress">{t("start.dagens.text")}</p>
        <Vaderstaplar timmar={klart?.timmar ?? exempeldag} etikett={`${dagen} ${t("dagens.grader", { min: klart?.dagen.min ?? 1, max: klart?.dagen.max ?? 4 })}`} />
        <Link href={klart ? "/dagens-skor" : "/skohyllan"} className="knapp knapp-ram">{klart ? t("dagens.oppna") : t("start.dagens.knapp")}</Link>
        {!klart && <p className="liten tyst">{t("start.dagens.exempel")} <Link href="/dagens-skor">{t("start.dagens.valjStad")}</Link></p>}
      </div>
    </section>
  );
}
