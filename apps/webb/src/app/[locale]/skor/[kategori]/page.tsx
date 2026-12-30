import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Butiken } from "@/butik/Butiken";
import { Miljo } from "@/komponenter/Miljo";
import { Texter } from "@/komponenter/Texter";
import { UrAdressen } from "@/lib/adress";
import { allaSkor } from "@/lib/butik";
import { urval } from "@/lib/kort";
import { delas, sidmeta } from "@/lib/meta";
import type { Miljonamn } from "@/lib/miljoer";
import { sorter, sorterI, type Sort } from "@/lib/sorter";

export const revalidate = 600;

const miljo: Partial<Record<Sort, Miljonamn>> = { sneakers: "kat-sneakers", kangor: "kat-kangor", ballerinor: "kat-ballerinor" };
const ar = (k: string): k is Sort => (sorter as string[]).includes(k);

export const generateStaticParams = async () => [...new Set((await allaSkor("sv")).map((s) => s.kategori))].map((kategori) => ({ kategori }));

export async function generateMetadata({ params }: PageProps<"/[locale]/skor/[kategori]">): Promise<Metadata> {
  const { locale, kategori } = await params;
  if (!ar(kategori)) return {};
  const t = await getTranslations({ locale: locale as "sv" });
  const finns = (await allaSkor(locale as "sv")).some((s) => s.kategori === kategori);
  /* En sort som är slut för stunden har kvar sin sida, men sökmotorerna får vänta tills det finns något på den. */
  return { ...sidmeta((await params).locale, t(`kategori.${kategori}`), t(`butik.kategoritext.${kategori}`), { pathname: "/skor/[kategori]", params: { kategori } }, delas[kategori]), ...(!finns && { robots: { index: false, follow: true } }) };
}

export default async function Kategorisida({ params }: PageProps<"/[locale]/skor/[kategori]">) {
  const { locale, kategori } = await params;
  setRequestLocale(locale as "sv");
  if (!ar(kategori)) notFound();
  const skor = await allaSkor(locale as "sv");
  const mina = skor.filter((s) => s.kategori === kategori);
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
        <Butiken urval={urval([...mina, ...skor.filter((s) => s.kategori !== kategori)])} totalt={mina.length} sorter={sorterI(skor)} kategori={kategori} {...(!bild && { rubrik, text })} />
      </UrAdressen>
    </Texter>
  );
}
