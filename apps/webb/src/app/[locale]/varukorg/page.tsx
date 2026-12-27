import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Korginnehall } from "@/komponenter/Korglada";
import { Texter } from "@/komponenter/Texter";
import { sidmeta } from "@/lib/meta";
import css from "@/verktyg/Verktyg.module.css";

export async function generateMetadata({ params }: PageProps<"/[locale]/varukorg">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "varukorg" });
  return { ...sidmeta(t("titel"), undefined, "/varukorg"), robots: { index: false } };
}

export default async function Varukorg({ params }: PageProps<"/[locale]/varukorg">) {
  setRequestLocale((await params).locale as "sv");
  const t = await getTranslations("varukorg");
  return (
    <Texter>
      <div className={`innehall ${css.sida}`}>
        <h1 className="rubrik">{t("titel")}</h1>
        <div className={css.smal}><Korginnehall /></div>
      </div>
    </Texter>
  );
}
