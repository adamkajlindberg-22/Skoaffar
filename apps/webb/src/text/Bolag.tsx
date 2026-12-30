import { getTranslations } from "next-intl/server";
import { foretag, foretagKlart } from "@/lib/foretag";
import css from "./Text.module.css";

/** Vem man handlar av. Uppgifter som inte är ifyllda syns som saknade. */
export async function Bolag() {
  const t = await getTranslations("textsidor");
  const saknas = <span className="tyst">{t("fyllsI")}</span>;
  return (
    <aside className={css.bolag} aria-labelledby="bolag">
      <h2 className="mellan" id="bolag">{t("bolag")}</h2>
      <dl>
        <dt className="stark">{t("namn")}</dt><dd>{foretag.namn ?? saknas}</dd>
        <dt className="stark">{t("orgnr")}</dt><dd>{foretag.orgnr ?? saknas}</dd>
        <dt className="stark">{t("adress")}</dt><dd>{foretag.adress ?? saknas}</dd>
        <dt className="stark">{t("mejl")}</dt><dd>{foretag.mejl ? <a href={`mailto:${foretag.mejl}`}>{foretag.mejl}</a> : saknas}</dd>
        <dt className="stark">{t("telefon")}</dt><dd>{foretag.telefon ? <a href={`tel:${foretag.telefon.replace(/[^+\d]/g, "")}`}>{foretag.telefon}</a> : saknas}</dd>
      </dl>
      {!foretagKlart && <p className="liten">{t("utkast")}</p>}
    </aside>
  );
}
