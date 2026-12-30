import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Butiken } from "@/butik/Butiken";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { allaSkor } from "@/lib/butik";
import { iOrdning } from "@/lib/filter";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { sorterI } from "@/lib/sorter";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/skor">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "butik" });
  return sidmeta((await params).locale, t("rubrik"), t("beskrivning"), "/skor", "/bilder/skovagg.webp");
}

export default async function Skor({ params }: PageProps<"/[locale]/skor">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const [t, skor] = await Promise.all([getTranslations("butik"), allaSkor(locale)]);
  return (
    <Texter namn={["butik", "start", "underlag", "vader", "material", "farg", "lastord", "onskelista"]}>
      <UrAdressen>
        <Butiken urval={urval(iOrdning(skor))} totalt={skor.length} sorter={sorterI(skor)} rubrik={t("rubrik")} />
      </UrAdressen>
    </Texter>
  );
}
