import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Sedan } from "@/komponenter/Sedan";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { Hylla } from "@/verktyg/Hylla";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/skohyllan">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "hyllan" });
  return sidmeta((await params).locale, t("titel"), t("beskrivning"), "/skohyllan", "/bilder/hyllan.webp");
}

export default async function Skohyllan({ params }: PageProps<"/[locale]/skohyllan">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  return <Texter namn={["hyllan", "skotyp", "farg", "material", "vader"]}><Hylla {...urval(await allaSkor(locale))} /><Sedan fran="hyllan" /></Texter>;
}
