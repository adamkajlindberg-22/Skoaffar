import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Sedan } from "@/komponenter/Sedan";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { allaSkor } from "@/lib/butik";
import { kort } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { Matcha } from "@/verktyg/Matcha";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/matcha">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "matcha" });
  return sidmeta(t("titel"), t("beskrivning"), "/matcha", "/bilder/matcha.webp");
}

export default async function Matchasidan({ params }: PageProps<"/[locale]/matcha">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const skor = (await allaSkor(locale)).map((s) => ({ ...kort(s), farg: s.farg }));
  return <Texter namn={["matcha", "farg", "fraga"]}><UrAdressen><Matcha skor={skor} /></UrAdressen><Sedan fran="matcha" /></Texter>;
}
