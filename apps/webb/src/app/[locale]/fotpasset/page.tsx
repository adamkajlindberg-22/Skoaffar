import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Miljo } from "@/komponenter/Miljo";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { sidmeta } from "@/lib/meta";
import { Fotpass } from "@/verktyg/Fotpass";
import css from "@/verktyg/Verktyg.module.css";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/fotpasset">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "fotpasset" });
  return sidmeta(t("titel"), t("beskrivning"), "/fotpasset", "/bilder/fotpass.webp");
}

export default async function Fotpasset({ params }: PageProps<"/[locale]/fotpasset">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const [t, skor] = await Promise.all([getTranslations("fotpasset"), allaSkor(locale)]);
  return (
    <Texter namn={["fotpasset", "skotyp"]}>
      <Miljo bild="fotpass">
        <h1 className="hero-rubrik">{t("rubrik")}</h1>
        <p className="ingress">{t("ingress")}</p>
        <a href="#mat" className="knapp knapp-kalk">{t("borja")}</a>
      </Miljo>
      <div id="mat" className={`innehall ${css.under}`}>
        <Fotpass skor={skor.map(({ handle, namn, typ, storlekar }) => ({ handle, namn, typ, storlekar }))} />
      </div>
    </Texter>
  );
}
