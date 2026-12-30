import type { Sko } from "@kardua/shopify";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Foto } from "@/komponenter/Foto";
import { Konstbild } from "@/komponenter/Konstbild";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { filmsko, matsko } from "@/lib/filmsko";
import { kort } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { blanda } from "@/lib/sorter";
import { Dagens } from "@/start/Dagens";
import { Erbjudandet } from "@/start/Erbjudandet";
import { Fortsatt } from "@/start/Fortsatt";
import { Isar } from "@/start/Isar";
import { Provning } from "@/start/Provning";
import { Rontgenscen } from "@/start/Rontgenscen";
import { Skorna } from "@/start/Skorna";
import { Skovaggen } from "@/start/Skovaggen";
import { Vaggen } from "@/start/Vaggen";
import { Verktygen } from "@/start/Verktygen";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as "sv", namespace: "meta" });
  return { ...sidmeta(locale, t("titel"), t("beskrivning"), "/"), title: { absolute: t("titel") } };
}

export default async function Start({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale as "sv");
  const t = await getTranslations();
  const skor = await allaSkor(locale as "sv" | "en");
  const golv = (g: "kullersten" | "sno" | "tra") => (
    <Konstbild bred={{ src: `/bilder/underlag-${g}.webp`, b: 5120, h: 2880 }} hog={{ src: `/bilder/underlag-${g}-mobil.webp`, b: 2160, h: 3840 }} alt={t("start.provning.alt", { underlag: t(`start.provning.${g}`).toLowerCase() })} sizes="max(100vw, 178vh)" hogSizes="max(100vw, 57vh)" />
  );
  return (
    <Texter namn={["start", "dagens", "verktyg"]}>
      <Vaggen
        dag={<Konstbild bred={{ src: "/bilder/hero-dag.webp", b: 3840, h: 2160 }} hog={{ src: "/bilder/hero-dag-mobil.webp", b: 2048, h: 4096 }} alt={t("start.hero.alt")} sizes="max(100vw, 178vh)" hogSizes="max(100vw, 50vh)" forst />}
        rontgen={<Konstbild bred={{ src: "/bilder/hero-rontgen.webp", b: 3840, h: 2160 }} hog={{ src: "/bilder/hero-rontgen-mobil.webp", b: 2048, h: 4096 }} alt={t("start.hero.altRontgen")} sizes="max(100vw, 178vh)" hogSizes="max(100vw, 50vh)" />}
      />
      <Fortsatt />
      <Skovaggen skor={skor} />
      <Skorna skor={blanda(skor, 8).map(kort)} />
      <Rontgenscen sko={kort(matsko(skor))} />
      <Isar
        rubrik={t("start.isar.rubrik")}
        alt={t("start.isar.alt")}
        stilla={<>
          <div data-start=""><Konstbild bred={{ src: "/bilder/isar-hel.webp", b: 3840, h: 2160 }} hog={{ src: "/bilder/isar-hel-mobil.webp", b: 2160, h: 3840 }} alt="" sizes="max(100vw, 178vh)" hogSizes="max(100vw, 57vh)" /></div>
          <div data-slut=""><Konstbild bred={{ src: "/bilder/isar.webp", b: 3840, h: 2160 }} hog={{ src: "/bilder/isar-mobil.webp", b: 2160, h: 3840 }} alt="" sizes="max(100vw, 178vh)" hogSizes="max(100vw, 57vh)" /></div>
        </>}
        delar={[
          { nyckel: "snoren", namn: t("start.isar.snoren"), material: filmsko.material.snoren ? t(`material.${filmsko.material.snoren}`) : "" },
          { nyckel: "ovandel", namn: t("start.isar.ovandel"), material: t(`material.${filmsko.material.ovandel ?? "saknas"}`) },
          { nyckel: "innersula", namn: t("start.isar.foder"), material: t(`material.${filmsko.material.foder ?? "saknas"}`) },
          { nyckel: "yttersula", namn: t("start.isar.yttersula"), material: t(`material.${filmsko.material.yttersula ?? "saknas"}`) },
        ]}
      />
      <Verktygen sko={skor.find((s) => s.modell && s.handle === "torg") ?? skor.find((s) => s.modell)} />
      <Dagens bild={<Foto src="/bilder/regn.webp" alt={t("start.dagens.alt")} fill sizes="(min-width: 900px) 95vw, (min-width: 600px) 178vw, 136vw" quality={86} />} />
      <Provning bilder={{ kullersten: golv("kullersten"), sno: golv("sno"), tra: golv("tra") }} />
      <Erbjudandet bild={<Konstbild telefon bred={{ src: "/bilder/verkstad.webp", b: 5120, h: 2880 }} hog={{ src: "/bilder/verkstad-telefon.webp", b: 2160, h: 2160 }} alt={t("start.erbjudande.alt")} sizes="max(100vw, 164vh)" hogSizes="max(100vw, 58vh)" />} />
    </Texter>
  );
}
