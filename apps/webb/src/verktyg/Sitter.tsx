"use client";

import type { Fotpar } from "@kardua/passform";
import { blanda, type Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Skokort } from "@/komponenter/Skokort";
import { useVem } from "@/komponenter/Vems";
import type { Kortsko } from "@/lib/kort";
import { sitter } from "@/lib/passa";
import css from "./Svep.module.css";
import v from "./Verktyg.module.css";

/** Svaret på mätningen: skor av olika sort som sitter, direkt under måttet. */
export function Sitter({ skor, par }: { skor: Kortsko[]; par: Fotpar }) {
  const t = useTranslations("fotpasset");
  const vem = useVem();
  const mina = skor.filter((s) => sitter(s as Sko, par));
  return (
    <section className={v.hog} aria-labelledby="sitter">
      <h2 className="rubrik" id="sitter">{mina.length ? t("sitterRubrik", { vem }) : t("ingaSitter")}</h2>
      {mina.length > 0 && <div className={css.lista}>{blanda(mina, 4).map((s) => <Skokort key={s.handle} sko={s} />)}</div>}
      {mina.length > 4 && <Link href={{ pathname: "/skor", query: { sitter: 1 } }} className="textknapp">{t("sitterAlla", { antal: mina.length })}</Link>}
    </section>
  );
}
