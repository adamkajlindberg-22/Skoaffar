import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Foto } from "@/komponenter/Foto";
import { Slinga } from "@/komponenter/Slinga";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { allaSkor } from "@/lib/butik";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { Fraga } from "@/verktyg/Fraga";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/fraga">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "fraga" });
  return sidmeta((await params).locale, t("titel"), t("beskrivning"), "/fraga", "/bilder/disk.webp");
}

export default async function Fragesidan({ params }: PageProps<"/[locale]/fraga">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const skor = await allaSkor(locale);
  return (
    <Texter namn={["fraga", "underlag", "vader", "farg", "matcha"]}>
      <UrAdressen>
        <Fraga {...urval(skor)}>
          <Slinga namn="disk" engang bild={<Foto src="/bilder/disk.webp" alt="" fill priority sizes="max(100vw, 178vh)" quality={86} />} />
        </Fraga>
      </UrAdressen>
    </Texter>
  );
}
