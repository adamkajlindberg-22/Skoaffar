"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { katalog } from "@/lib/katalog";
import { sorter, sorterI, tillfallen, type Sort } from "@/lib/sorter";
import css from "./Skomeny.module.css";
import { Sorter } from "./Sorter";

/** Hela utbudet under Skor i menyn: sorterna med en sko var, och vad man ska göra. */
export function Skomeny({ stang }: { stang: () => void }) {
  const t = useTranslations("meny");
  const s = useTranslations("sokning");
  const [finns, satt] = useState<Sort[]>(sorter);
  /* En sort som tagit slut ska inte leda till en tom sida. */
  useEffect(() => { let kvar = true; katalog().then((s) => { if (kvar) satt(sorterI(s)); }, () => 0); return () => { kvar = false; }; }, []);
  return (
    <div className={css.panel}>
      <Sorter sorter={finns} rutor gor={stang} />
      <div className={css.sida}>
        <p className="stark">{t("tillfallen")}</p>
        <ul>{tillfallen.map((n) => <li key={n}><Link href={{ pathname: "/skor", query: { q: t(`tillfalle.${n}.sok`) } }} onClick={stang}>{t(`tillfalle.${n}.namn`)}</Link></li>)}</ul>
        <Link href="/skor" className="knapp knapp-ram" onClick={stang}>{t("allaSkor")}</Link>
        <Link href="/hjalp-mig-valja" className="textknapp" onClick={stang}>{s("verktygsnamn.valj")}</Link>
      </div>
    </div>
  );
}
