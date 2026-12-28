"use client";

import { oppetKop } from "@kardua/passform";
import { useLocale, useTranslations } from "next-intl";
import { getPathname, Link } from "@/i18n/navigation";
import type { Sprakkod } from "@/i18n/routing";
import { visaDag } from "@/lib/form";
import { kalenderfil } from "@/lib/kalender";
import { idag, type Hyllsko } from "@/lib/kund";
import { sparaFil } from "@/lib/sparafil";
import css from "./Verktyg.module.css";

/** Sista dagen att lämna tillbaka skorna. Dagen sägs rakt ut, utan nedräkning, och går att lägga i kundens egen kalender. */
export function Oppetkop({ sko }: { sko: Hyllsko }) {
  const t = useTranslations("hyllan");
  const sprak = useLocale() as Sprakkod;
  const sista = oppetKop(sko, idag());
  if (!sista) return null;
  const spara = () => void sparaFil(new Blob([kalenderfil({
    dag: sista, fore: 3, id: `retur-${sko.id}`,
    titel: t("kalenderTitel", { namn: sko.namn }),
    text: t("kalenderText", { lank: new URL(getPathname({ locale: sprak, href: "/frakt-och-retur" }), location.href).href }),
  })], { type: "text/calendar;charset=utf-8" }), "kardua.ics");
  return (
    <div>
      <p className="stark">{t("oppet", { dag: visaDag(new Date(`${sista}T12:00:00`), sprak) })}</p>
      <p className="liten tyst">{t("oppetHjalp", { kom: visaDag(new Date(`${sko.kom}T12:00:00`), sprak) })}</p>
      <div className={css.rad} style={{ marginTop: 8 }}>
        <button type="button" className="textknapp" onClick={spara}>{t("kalender")}</button>
        <Link href="/frakt-och-retur" className="textknapp">{t("saLamnar")}</Link>
      </div>
    </div>
  );
}
