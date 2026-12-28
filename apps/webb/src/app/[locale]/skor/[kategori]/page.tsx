import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Butiken } from "@/butik/Butiken";
import { Miljo } from "@/komponenter/Miljo";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { allaSkor } from "@/lib/butik";
import { delas, sidmeta } from "@/lib/meta";
import type { Miljonamn } from "@/lib/miljoer";
import { sorter, type Sort } from "@/lib/sorter";

export const revalidate = 600;

const miljo: Partial<Record<Sort, Miljonamn>> = { sneakers: "kat-sneakers", kangor: "kat-kangor", ballerinor: "kat-ballerinor" };
const ar = (k: string): k is Sort => (sorter as string[]).includes(k);

export const generateStaticParams = async () => [...new Set((await allaSkor("sv")).map((s) => s.kategori))].map((kategori) => ({ kategori }));

export async function generateMetadata({ params }: PageProps<"/[locale]/skor/[kategori]">): Promise<Metadata> {
  const { locale, kategori } = await params;
  if (!ar(kategori)) return {};
  const t = await getTranslations({ locale: locale as "sv" });
  return sidmeta(t(`kategori.${kategori}`), t(`butik.kategoritext.${kategori}`), { pathname: "/skor/[kategori]", params: { kategori } }, delas[kategori]);
}

export default async function Kategorisida({ params }: PageProps<"/[locale]/skor/[kategori]">) {
  const { locale, kategori } = await params;
  setRequestLocale(locale as "sv");
  const skor = await allaSkor(locale as "sv");
  if (!ar(kategori) || !skor.some((s) => s.kategori === kategori)) notFound();
  const t = await getTranslations();
  const bild = miljo[kategori];
  const rubrik = t(`kategori.${kategori}`);
  const text = t(`butik.kategoritext.${kategori}`);
  return (
    <Texter namn={["butik", "start", "underlag", "vader", "material", "farg", "lastord", "onskelista"]}>
      {bild && (
        <Miljo bild={bild}>
          <h1 className="hero-rubrik">{rubrik}</h1>
          <p className="ingress">{text}</p>
        </Miljo>
      )}
      <UrAdressen>
        <Butiken skor={skor} kategori={kategori} {...(!bild && { rubrik, text })} />
      </UrAdressen>
    </Texter>
  );
}
