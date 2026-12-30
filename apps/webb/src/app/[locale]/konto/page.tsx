import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Miljo } from "@/komponenter/Miljo";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { sidmeta } from "@/lib/meta";
import { Konto, Kontoingress } from "@/verktyg/Konto";
import css from "@/verktyg/Verktyg.module.css";

export async function generateMetadata({ params }: PageProps<"/[locale]/konto">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "konto" });
  return { ...sidmeta((await params).locale, t("titel"), t("beskrivning"), "/konto", "/bilder/konto.webp"), robots: { index: false } };
}

export default async function Kontosidan({ params }: PageProps<"/[locale]/konto">) {
  setRequestLocale((await params).locale as "sv");
  const t = await getTranslations("konto");
  return (
    <Texter namn={["konto"]}>
      <Miljo bild="konto" hel uppe>
        <h1 className="hero-rubrik">{t("rubrik")}</h1>
        <Kontoingress />
      </Miljo>
      <div className={`innehall ${css.under}`}><UrAdressen><Konto /></UrAdressen></div>
    </Texter>
  );
}
