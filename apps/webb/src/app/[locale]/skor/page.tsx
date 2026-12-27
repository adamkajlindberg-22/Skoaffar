import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Butiken } from "@/butik/Butiken";
import { Tradning } from "@/komponenter/Snore";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { sidmeta } from "@/lib/meta";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/skor">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "butik" });
  return sidmeta(t("rubrik"), t("beskrivning"), "/skor");
}

export default async function Skor({ params }: PageProps<"/[locale]/skor">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const t = await getTranslations("butik");
  return (
    <Texter namn={["butik", "start", "kategori", "underlag", "vader", "material", "farg", "lastord"]}>
      <Suspense fallback={<div className="innehall" style={{ paddingBlock: 200 }}><Tradning text={t("hamtar")} /></div>}>
        <Butiken skor={await allaSkor(locale)} rubrik={t("rubrik")} />
      </Suspense>
    </Texter>
  );
}
