import type { Sko } from "@kardua/shopify";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import type { Kortsko } from "@/komponenter/Skokort";
import { Konstbild } from "@/komponenter/Konstbild";
import { Texter } from "@/komponenter/Texter";
import { allaSkor, filmsko } from "@/lib/butik";
import { Dagens } from "@/start/Dagens";
import { Isar } from "@/start/Isar";
import { Provning } from "@/start/Provning";
import { Rontgenscen } from "@/start/Rontgenscen";
import { Skorna } from "@/start/Skorna";
import { Vaggen } from "@/start/Vaggen";

export const revalidate = 600;

const kort = ({ handle, namn, kategori, typ, alt, pris, forePris, storlekar, granser, bilder, exempel }: Sko): Kortsko => ({ handle, namn, kategori, typ, alt, pris, forePris, storlekar, granser, bilder, exempel });

export default async function Start({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale as "sv");
  const t = await getTranslations();
  const skor = await allaSkor(locale as "sv" | "en");
  const matt = Object.fromEntries(filmsko.storlekar.flatMap((s) => (s.matt ? [[s.eu, s.matt.inreLangd]] : [])));
  const golv = (g: "kullersten" | "sno" | "tra") => (
    <Konstbild bred={{ src: `/bilder/underlag-${g}.webp`, b: 3840, h: 2160 }} hog={{ src: `/bilder/underlag-${g}-mobil.webp`, b: 2160, h: 3840 }} alt={t("start.provning.alt", { underlag: t(`start.provning.${g}`).toLowerCase() })} sizes="max(100vw, 178vh)" hogSizes="max(100vw, 57vh)" />
  );
  return (
    <Texter namn={["start", "dagens"]}>
      <Vaggen
        dag={<Konstbild bred={{ src: "/bilder/hero-dag.webp", b: 3840, h: 2160 }} hog={{ src: "/bilder/hero-dag-mobil.webp", b: 1800, h: 3600 }} alt={t("start.hero.alt")} sizes="max(100vw, 178vh)" hogSizes="max(100vw, 50vh)" forst />}
        rontgen={<Konstbild bred={{ src: "/bilder/hero-rontgen.webp", b: 3840, h: 2160 }} hog={{ src: "/bilder/hero-rontgen-mobil.webp", b: 1800, h: 3600 }} alt={t("start.hero.altRontgen")} sizes="max(100vw, 178vh)" hogSizes="max(100vw, 50vh)" />}
      />
      <Rontgenscen skor={matt} />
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
      <Skorna skor={skor.slice(0, 8).map(kort)} />
      <Dagens bild={<Image src="/bilder/regn.webp" alt={skor.find((s) => s.handle === "backe")?.alt[locale as "sv"] ?? ""} fill sizes="(min-width: 900px) 55vw, 100vw" quality={86} />} />
      <Provning bilder={{ kullersten: golv("kullersten"), sno: golv("sno"), tra: golv("tra") }} />
    </Texter>
  );
}
