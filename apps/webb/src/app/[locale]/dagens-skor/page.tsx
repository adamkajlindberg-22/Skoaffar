import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Sedan } from "@/komponenter/Sedan";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { sidmeta } from "@/lib/meta";
import { Dagenssida } from "@/verktyg/Dagenssida";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/dagens-skor">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "dagens" });
  return sidmeta(t("titel"), t("ingress"), "/dagens-skor", "/bilder/regn.webp");
}

export default async function DagensSkor({ params }: PageProps<"/[locale]/dagens-skor">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  return <Texter namn={["dagens", "hyllan", "vader"]}><Dagenssida skor={await allaSkor(locale)} /><Sedan fran="dagens" /></Texter>;
}
