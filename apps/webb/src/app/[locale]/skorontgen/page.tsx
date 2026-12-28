import { utrymme, type Skotyp } from "@kardua/passform";
import type { Metadata } from "next";
import { blanda } from "@kardua/shopify";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Sedan } from "@/komponenter/Sedan";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { sidmeta } from "@/lib/meta";
import { RontgenUrAdressen } from "@/verktyg/RontgenUrAdressen";
import css from "@/verktyg/Verktyg.module.css";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/skorontgen">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "rontgen" });
  return sidmeta(t("titel"), t("beskrivning"), "/skorontgen", "/bilder/hero-rontgen.webp");
}

export default async function Skorontgen({ params }: PageProps<"/[locale]/skorontgen">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const [t, typ, skor] = await Promise.all([getTranslations("rontgen"), getTranslations("skotyp"), allaSkor(locale).then((s) => blanda(s))]);
  return (
    <Texter namn={["rontgen"]}>
      <div data-ljus="rontgen" data-nattsida="">
        <div className={`innehall ${css.sida}`}>
          <RontgenUrAdressen skor={skor}>
            <h1 className="rubrik">{t("rubrik")}</h1>
            <p className="ingress">{t("ingress")}</p>
          </RontgenUrAdressen>
          <section className={css.tva} data-topp="">
            <div className={css.hog}>
              <h2 className="mellan">{t("sa")}</h2>
              <p>{t("saText")}</p>
              <p className="liten tyst">{t("ansvar")}</p>
            </div>
            <table className={css.tabell}>
              <caption className="dold">{t("behov")}</caption>
              <thead><tr><th scope="col" colSpan={2}>{t("behov")}</th></tr></thead>
              <tbody>{(Object.keys(utrymme) as Skotyp[]).map((s) => <tr key={s}><td>{typ(s)}</td><td>{t("fran", { min: utrymme[s][0], max: utrymme[s][1] })}</td></tr>)}</tbody>
            </table>
          </section>
        </div>
      </div>
      <Sedan fran="rontgen" />
    </Texter>
  );
}
