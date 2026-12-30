import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { allaSkor } from "@/lib/butik";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { Valj } from "@/verktyg/Valj";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/hjalp-mig-valja">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "valj" });
  return sidmeta((await params).locale, t("titel"), t("beskrivning"), "/hjalp-mig-valja", "/bilder/valj.webp");
}

export default async function Valjsidan({ params }: PageProps<"/[locale]/hjalp-mig-valja">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  return <Texter namn={["valj", "matcha", "farg", "vader", "underlag", "verktyg"]}><UrAdressen><Valj {...urval(await allaSkor(locale))} /></UrAdressen></Texter>;
}
