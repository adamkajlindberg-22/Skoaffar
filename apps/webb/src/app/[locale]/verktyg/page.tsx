import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { sidmeta } from "@/lib/meta";
import { Verktygslada } from "@/verktyg/Verktygslada";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/verktyg">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "verktyg" });
  return sidmeta(t("titel"), t("beskrivning"), "/verktyg", "/bilder/fotpass.webp");
}

export default async function Verktyg({ params }: PageProps<"/[locale]/verktyg">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const skor = await allaSkor(locale);
  /* Skon som står på golvet i fotot, om den finns i butiken. */
  const sko = skor.find((s) => s.modell && s.handle === "torg") ?? skor.find((s) => s.modell);
  return <Texter namn={["verktyg"]}><Verktygslada sko={sko ? { kategori: sko.kategori, handle: sko.handle } : null} /></Texter>;
}
