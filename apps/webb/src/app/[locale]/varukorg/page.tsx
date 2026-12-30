import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Korgforslag, Korginnehall } from "@/komponenter/Korglada";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { iOrdning } from "@/lib/filter";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import css from "@/verktyg/Verktyg.module.css";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/varukorg">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "varukorg" });
  return { ...sidmeta((await params).locale, t("titel"), undefined, "/varukorg"), robots: { index: false } };
}

export default async function Varukorg({ params }: PageProps<"/[locale]/varukorg">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const [t, skor] = await Promise.all([getTranslations("varukorg"), allaSkor(locale)]);
  return (
    <Texter>
      <div className={`innehall ${css.sida}`}>
        <h1 className="rubrik">{t("titel")}</h1>
        <Korginnehall />
        <Korgforslag {...urval(iOrdning(skor), 4)} />
      </div>
    </Texter>
  );
}
