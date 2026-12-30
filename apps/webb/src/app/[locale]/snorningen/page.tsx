import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Sedan } from "@/komponenter/Sedan";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { sidmeta } from "@/lib/meta";
import { Snorning } from "@/verktyg/Snorning";

export async function generateMetadata({ params }: PageProps<"/[locale]/snorningen">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "snorningen" });
  return sidmeta((await params).locale, t("titel"), t("beskrivning"), "/snorningen", "/bilder/snorning.webp");
}

export default async function Snorningen({ params }: PageProps<"/[locale]/snorningen">) {
  setRequestLocale((await params).locale as "sv" | "en");
  return <Texter namn={["snorningen"]}><UrAdressen><Snorning /></UrAdressen><Sedan fran="snorningen" /></Texter>;
}
