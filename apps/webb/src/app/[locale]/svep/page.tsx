import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { Svep } from "@/verktyg/Svep";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/svep">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "svep" });
  return sidmeta((await params).locale, t("titel"), t("beskrivning"), "/svep", "/bilder/svep.webp");
}

export default async function Svepsidan({ params }: PageProps<"/[locale]/svep">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  return <Texter namn={["svep", "onskelista"]}><Svep {...urval(await allaSkor(locale))} /></Texter>;
}
