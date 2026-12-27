import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Butiken } from "@/butik/Butiken";
import { Tradning } from "@/komponenter/Snore";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { sidmeta } from "@/lib/meta";

export const revalidate = 600;

const kategorier = ["sneakers", "kangor", "ballerinor", "loafers", "pumps", "lopskor"] as const;
type Kategori = (typeof kategorier)[number];
const ar = (k: string): k is Kategori => (kategorier as readonly string[]).includes(k);

export const generateStaticParams = async () => [...new Set((await allaSkor("sv")).map((s) => s.kategori))].map((kategori) => ({ kategori }));

export async function generateMetadata({ params }: PageProps<"/[locale]/skor/[kategori]">): Promise<Metadata> {
  const { locale, kategori } = await params;
  if (!ar(kategori)) return {};
  const t = await getTranslations({ locale: locale as "sv" });
  return sidmeta(t(`kategori.${kategori}`), t("butik.beskrivning"), { pathname: "/skor/[kategori]", params: { kategori } });
}

export default async function Kategorisida({ params }: PageProps<"/[locale]/skor/[kategori]">) {
  const { locale, kategori } = await params;
  setRequestLocale(locale as "sv");
  const skor = await allaSkor(locale as "sv");
  if (!ar(kategori) || !skor.some((s) => s.kategori === kategori)) notFound();
  const t = await getTranslations();
  return (
    <Texter namn={["butik", "start", "kategori", "underlag", "vader", "material", "farg", "lastord"]}>
      <Suspense fallback={<div className="innehall" style={{ paddingBlock: 200 }}><Tradning text={t("butik.hamtar")} /></div>}>
        <Butiken skor={skor} kategori={kategori} rubrik={t(`kategori.${kategori}`)} />
      </Suspense>
    </Texter>
  );
}
