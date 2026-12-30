import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { sidmeta } from "@/lib/meta";
import { Angra } from "@/text/Angra";
import css from "@/text/Text.module.css";

export async function generateMetadata({ params }: PageProps<"/[locale]/angra">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "angra" });
  return sidmeta((await params).locale, t("rubrik"), t("ingress"), "/angra");
}

export default async function Angrasidan({ params }: PageProps<"/[locale]/angra">) {
  setRequestLocale((await params).locale as "sv");
  const t = await getTranslations("angra");
  return (
    <Texter namn={["angra"]}>
      <div className={`innehall ${css.sida}`}>
        <header className={css.topp}><h1 className="rubrik">{t("rubrik")}</h1><p className="ingress">{t("ingress")}</p></header>
        <UrAdressen><Angra /></UrAdressen>
      </div>
    </Texter>
  );
}
