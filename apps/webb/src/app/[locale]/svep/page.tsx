import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { ForFa } from "@/verktyg/medSkor";
import { Svep } from "@/verktyg/Svep";
import css from "@/verktyg/Verktyg.module.css";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/svep">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "svep" });
  return sidmeta((await params).locale, t("titel"), t("beskrivning"), "/svep", "/bilder/svep.webp");
}

export default async function Svepsidan({ params }: PageProps<"/[locale]/svep">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const [t, skor] = await Promise.all([getTranslations("svep"), allaSkor(locale)]);
  /* Med färre än fyra skor finns inget att svepa bland. */
  if (skor.length < 4) return <Texter namn={["svep", "onskelista"]}><div className={`innehall ${css.sida}`}><h1 className="rubrik">{t("rubrik")}</h1><ForFa /></div></Texter>;
  return <Texter namn={["svep", "onskelista"]}><Svep {...urval(skor)} /></Texter>;
}
