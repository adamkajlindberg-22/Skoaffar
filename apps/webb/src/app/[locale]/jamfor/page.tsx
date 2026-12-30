import type { Metadata } from "next";
import { blanda } from "@kardua/shopify";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Sedan } from "@/komponenter/Sedan";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { Jamfor } from "@/verktyg/Jamfor";
import css from "@/verktyg/Verktyg.module.css";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/jamfor">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "jamfor" });
  return sidmeta((await params).locale, t("titel"), t("beskrivning"), "/jamfor", "/bilder/disk.webp");
}

export default async function Jamforsidan({ params }: PageProps<"/[locale]/jamfor">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const [t, skor] = await Promise.all([getTranslations("jamfor"), allaSkor(locale).then((s) => blanda(s))]);
  return (
    <Texter namn={["jamfor", "material", "vader", "farg"]}>
      <div className={`innehall ${css.sida}`}>
        <h1 className="rubrik">{t("rubrik")}</h1>
        <Jamfor {...urval(skor)} />
      </div>
      <Sedan fran="jamfor" />
    </Texter>
  );
}
