import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Miljo } from "@/komponenter/Miljo";
import { Sedan } from "@/komponenter/Sedan";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { Borja } from "@/verktyg/Borja";
import { Fotpass } from "@/verktyg/Fotpass";
import css from "@/verktyg/Verktyg.module.css";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/fotpasset">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "fotpasset" });
  return sidmeta((await params).locale, t("titel"), t("beskrivning"), "/fotpasset", "/bilder/fotpass.webp");
}

export default async function Fotpasset({ params }: PageProps<"/[locale]/fotpasset">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const [t, skor] = await Promise.all([getTranslations("fotpasset"), allaSkor(locale)]);
  return (
    <Texter namn={["fotpasset", "skotyp", "valj"]}>
      <Miljo bild="fotpass">
        <h1 className="hero-rubrik">{t("rubrik")}</h1>
        <p className="ingress">{t("ingress")}</p>
        <Borja />
      </Miljo>
      <div id="mat" className={`innehall ${css.under}`}>
        <Fotpass {...urval(skor)} />
      </div>
      <Sedan fran="fotpasset" />
    </Texter>
  );
}
