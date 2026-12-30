import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { innehall } from "@/innehall";
import { Miljo } from "@/komponenter/Miljo";
import { foretag } from "@/lib/foretag";
import { sidmeta } from "@/lib/meta";
import { medLankar } from "@/text/Stycke";
import css from "@/text/Text.module.css";

export async function generateMetadata({ params }: PageProps<"/[locale]/kundservice">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "textsidor" });
  return sidmeta((await params).locale, t("service.titel"), t("service.ingress"), "/kundservice", "/bilder/disk.webp");
}

export default async function Kundservice({ params }: PageProps<"/[locale]/kundservice">) {
  const { locale } = await params;
  setRequestLocale(locale as "sv");
  const t = await getTranslations("textsidor");
  return (
    <>
      <Miljo bild="disk" hel uppe><h1 className="hero-rubrik">{t("service.rubrik")}</h1><p className="ingress">{t("service.ingress")}</p></Miljo>
      <div className={`innehall ${css.under} ${css.service}`}>
        <section className={css.fragor} aria-label={t("service.vanliga")}>
          {innehall(locale).fragor.map((f) => <details key={f.fraga} name="fraga"><summary>{f.fraga}</summary><p>{medLankar(f.svar)}</p></details>)}
        </section>
        <section className={css.topp} aria-labelledby="skriv">
          <h2 className="rubrik" id="skriv">{t("service.skriv")}</h2>
          <p>{t(foretag.mejl ? "service.svar" : "service.stangt")}</p>
          <div className={css.vidare}>
            {foretag.mejl && <a className="knapp" href={`mailto:${foretag.mejl}`}>{foretag.mejl}</a>}
            {foretag.telefon && <a className="textknapp" href={`tel:${foretag.telefon.replace(/[^+\d]/g, "")}`}>{foretag.telefon}</a>}
            <Link className={foretag.mejl ? "textknapp" : "knapp"} href="/fraga">{t("service.fraga")}</Link>
          </div>
        </section>
      </div>
    </>
  );
}
