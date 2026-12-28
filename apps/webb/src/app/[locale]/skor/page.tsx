import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Butiken } from "@/butik/Butiken";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { allaSkor } from "@/lib/butik";
import { sidmeta } from "@/lib/meta";
import { blanda } from "@/lib/sorter";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/skor">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "butik" });
  return sidmeta(t("rubrik"), t("beskrivning"), "/skor", "/bilder/skovagg.webp");
}

export default async function Skor({ params }: PageProps<"/[locale]/skor">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const t = await getTranslations("butik");
  return (
    <Texter namn={["butik", "start", "underlag", "vader", "material", "farg", "lastord", "onskelista"]}>
      <UrAdressen>
        <Butiken skor={blanda(await allaSkor(locale))} rubrik={t("rubrik")} />
      </UrAdressen>
    </Texter>
  );
}
