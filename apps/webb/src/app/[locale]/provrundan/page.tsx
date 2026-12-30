import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Miljo } from "@/komponenter/Miljo";
import { Sedan } from "@/komponenter/Sedan";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { allaSkor } from "@/lib/butik";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { Provrunda } from "@/verktyg/Provrunda";
import css from "@/verktyg/Verktyg.module.css";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/provrundan">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "provrundan" });
  return sidmeta((await params).locale, t("titel"), t("beskrivning"), "/provrundan", "/bilder/provrunda.webp");
}

export default async function Provrundan({ params }: PageProps<"/[locale]/provrundan">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const [t, skor] = await Promise.all([getTranslations("provrundan"), allaSkor(locale)]);
  return (
    <Texter namn={["provrundan", "hyllan"]}>
      <Miljo bild="provrunda">
        <h1 className="hero-rubrik">{t("rubrik")}</h1>
        <p className="ingress">{t("ingress")}</p>
      </Miljo>
      <div className={`innehall ${css.under}`}><UrAdressen><Provrunda {...urval(skor)} /></UrAdressen></div>
      <Sedan fran="provrundan" />
    </Texter>
  );
}
