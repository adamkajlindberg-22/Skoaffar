import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Miljo } from "@/komponenter/Miljo";
import { Sedan } from "@/komponenter/Sedan";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { allVard } from "@/lib/butik";
import { sidmeta } from "@/lib/meta";
import { Vardguide } from "@/verktyg/Vardguide";
import css from "@/verktyg/Verktyg.module.css";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/skovard">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "skovard" });
  return sidmeta((await params).locale, t("titel"), t("beskrivning"), "/skovard", "/bilder/skovard.webp");
}

export default async function Skovard({ params }: PageProps<"/[locale]/skovard">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const [t, varor] = await Promise.all([getTranslations("skovard"), allVard(locale)]);
  return (
    <Texter namn={["skovard", "laga", "material", "hyllan", "produkt"]}>
      <Miljo bild="skovard" hel>
        <h1 className="hero-rubrik">{t("rubrik")}</h1>
        <p className="ingress">{t("ingress")}</p>
      </Miljo>
      <div className={`innehall ${css.under}`}><UrAdressen><Vardguide varor={varor} /></UrAdressen></div>
      <Sedan fran="skovard" />
    </Texter>
  );
}
