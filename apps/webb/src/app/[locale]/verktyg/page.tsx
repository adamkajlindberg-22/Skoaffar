import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { sidmeta } from "@/lib/meta";
import { antalVerktyg } from "@/lib/verktygen";
import { Verktygslada } from "@/verktyg/Verktygslada";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/verktyg">): Promise<Metadata> {
  const locale = (await params).locale as "sv";
  const [t, skor] = await Promise.all([getTranslations({ locale, namespace: "verktyg" }), allaSkor(locale).catch(() => [])]);
  return sidmeta((await params).locale, t("titel"), t("beskrivning", { antal: antalVerktyg(skor.some((s) => s.modell)) }), "/verktyg", "/bilder/fotpass.webp");
}

export default async function Verktyg({ params }: PageProps<"/[locale]/verktyg">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const skor = await allaSkor(locale);
  return <Texter namn={["verktyg"]}><Verktygslada skor={skor.filter((s) => s.modell).map((s) => ({ kategori: s.kategori, handle: s.handle }))} /></Texter>;
}
