import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Sedan } from "@/komponenter/Sedan";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { sidmeta } from "@/lib/meta";
import { Packa } from "@/verktyg/Packa";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/packa">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "packa" });
  return sidmeta(t("titel"), t("beskrivning"), "/packa", "/bilder/packa.webp");
}

export default async function Packsidan({ params }: PageProps<"/[locale]/packa">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  return <Texter namn={["packa", "vader", "underlag"]}><Packa skor={await allaSkor(locale)} /><Sedan fran="packa" /></Texter>;
}
