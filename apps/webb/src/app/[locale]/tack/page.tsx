import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Miljo } from "@/komponenter/Miljo";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { Tack, Tackrubrik } from "@/verktyg/Tack";

export async function generateMetadata({ params }: PageProps<"/[locale]/tack">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "tack" });
  return { ...sidmeta((await params).locale, t("titel"), undefined, "/tack"), robots: { index: false } };
}

export default async function Tacksidan({ params }: PageProps<"/[locale]/tack">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const skor = await allaSkor(locale);
  return (
    <Texter namn={["tack"]}>
      <Miljo bild="tack">
        <Tackrubrik />
      </Miljo>
      <Tack {...urval(skor)} />
    </Texter>
  );
}
