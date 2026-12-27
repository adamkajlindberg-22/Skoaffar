"use client";

import type { Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Skokort } from "@/komponenter/Skokort";
import type { Kortsko } from "@/lib/kort";
import { useFotpass } from "@/lib/kund";
import { sitter } from "@/lib/passa";
import css from "./Skorna.module.css";

/** Scen 4. Åtta skor i ett ojämnt rutnät och en ruta där man beskriver vad man letar efter. */
export function Skorna({ skor }: { skor: Kortsko[] }) {
  const t = useTranslations();
  const pass = useFotpass();
  const antal = pass ? skor.filter((s) => sitter(s as Sko, pass.par)).length : 0;
  return (
    <section className={`innehall ${css.scen}`}>
      <div className={css.topp}>
        <h2 className="rubrik">{t("start.skor.rubrik")}</h2>
        {pass
          ? <Link href={{ pathname: "/skor", query: { sitter: "1" } }} className="knapp knapp-ram">{t("start.skor.sitter", { antal, alla: skor.length })}</Link>
          : <Link href="/fotpasset" className="knapp knapp-ram">{t("start.skor.mat")}</Link>}
      </div>
      <div className={css.rutnat}>
        {skor.map((s, i) => <Skokort key={s.handle} sko={s} stor={i === 0} medExempel className={i === 0 ? css.stor : undefined} sizes={i === 0 ? "(min-width: 900px) 50vw, 100vw" : undefined} />)}
        <Link href="/fraga" className={css.fraga}>
          <span className={css.frubrik}>{t("start.skor.fraga")}</span>
          <span>{t("start.skor.fragaExempel")}</span>
          <span className="knapp knapp-kalk">{t("start.skor.fragaKnapp")}</span>
        </Link>
      </div>
      {skor.some((s) => s.exempel) && <p className="liten tyst">{t("gemensamt.exempel")}{!pass && ` ${t("passning.exempelfot")}`}</p>}
    </section>
  );
}
