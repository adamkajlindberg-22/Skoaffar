import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Miljo } from "@/komponenter/Miljo";
import css from "@/text/Text.module.css";

export default async function Finnsinte() {
  const t = await getTranslations("textsidor.borta");
  return (
    <Miljo bild="borta" hel uppe forst={false}>
      <h1 className="hero-rubrik">{t("rubrik")}</h1>
      <p className="ingress">{t("ingress")}</p>
      <div className={css.vidare}><Link className="knapp" href="/">{t("start")}</Link><Link className={`knapp knapp-ram ${css.fylld}`} href="/skor">{t("skor")}</Link></div>
    </Miljo>
  );
}
