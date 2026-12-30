"use client";

import type { Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Fragaruta } from "@/komponenter/Fragaruta";
import { Skokort } from "@/komponenter/Skokort";
import type { Kortsko } from "@/lib/kort";
import { useFotpass, useVems } from "@/lib/kund";
import { sitter } from "@/lib/passa";
import css from "./Skorna.module.css";

/** Scen 4. Åtta skor i ett ojämnt rutnät och en ruta där man beskriver vad man letar efter. */
export function Skorna({ skor }: { skor: Kortsko[] }) {
  const t = useTranslations();
  const pass = useFotpass();
  const namn = useVems();
  const antal = pass ? skor.filter((s) => sitter(s as Sko, pass.par)).length : 0;
  if (!skor.length) return null;
  return (
    <section className={`innehall ${css.scen}`}>
      <div className={css.topp}>
        <h2 className="rubrik">{t("start.skor.rubrik")}</h2>
        {pass
          ? <Link href={{ pathname: "/skor", query: { sitter: "1" } }} className="knapp knapp-ram">{t("start.skor.sitter", { antal, alla: skor.length, namn })}</Link>
          : <Link href="/fotpasset" className="knapp knapp-ram">{t("start.skor.mat")}</Link>}
      </div>
      <div className={css.ram}><div className={css.rutnat}>
        {skor.map((s, i) => <Skokort key={s.handle} sko={s} stor={i === 0} className={i === 0 ? css.stor : undefined} sizes={i === 0 ? "(min-width: 900px) 98vw, 136vw" : undefined} />)}
        <Fragaruta className={css.fraga} />
      </div></div>
      {skor.some((s) => s.exempel) && <p className="liten tyst">{t("gemensamt.exempel")}</p>}
    </section>
  );
}
