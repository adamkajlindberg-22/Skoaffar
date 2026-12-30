import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Foto } from "@/komponenter/Foto";
import { Link } from "@/i18n/navigation";
import { guidenamn, innehall } from "@/innehall";
import { sidmeta } from "@/lib/meta";
import css from "@/text/Text.module.css";

export async function generateMetadata({ params }: PageProps<"/[locale]/guider">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "textsidor" });
  return sidmeta((await params).locale, t("guider.titel"), t("guider.ingress"), "/guider", "/bilder/fotpass.webp");
}

export default async function Guider({ params }: PageProps<"/[locale]/guider">) {
  const { locale } = await params;
  setRequestLocale(locale as "sv");
  const t = await getTranslations("textsidor");
  const { guider } = innehall(locale);
  return (
    <div className={`innehall ${css.sida}`}>
      <header className={css.topp}><h1 className="rubrik">{t("guider.rubrik")}</h1><p className="ingress">{t("guider.ingress")}</p></header>
      <div className={css.guider}>
        {guidenamn.map((n, i) => (
          <Link key={n} className={css.guide} href={{ pathname: "/guider/[guide]", params: { guide: n } }}>
            <div className={css.bild}><Foto src={guider[n].bild} alt="" fill quality={86} priority={i === 0} sizes={i === 0 ? "(min-width: 900px) 100vw, 134vw" : "(min-width: 900px) 50vw, 134vw"} /></div>
            <h2 className="mellan">{guider[n].titel}</h2>
            <p>{guider[n].beskrivning}</p>
            <p className="liten tyst">{t("guider.minuter", { antal: guider[n].minuter })}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
