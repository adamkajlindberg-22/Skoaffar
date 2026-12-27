import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Texter } from "@/komponenter/Texter";
import { sidmeta } from "@/lib/meta";
import { Verktygslada } from "@/verktyg/Verktygslada";

export async function generateMetadata({ params }: PageProps<"/[locale]/verktyg">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "verktyg" });
  return sidmeta(t("titel"), t("beskrivning"), "/verktyg", "/bilder/fotpass.webp");
}

export default async function Verktyg({ params }: PageProps<"/[locale]/verktyg">) {
  setRequestLocale((await params).locale as "sv" | "en");
  return <Texter namn={["verktyg"]}><Verktygslada /></Texter>;
}
