import type { Metadata } from "next";
import { blanda } from "@kardua/shopify";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Foto } from "@/komponenter/Foto";
import { Miljo } from "@/komponenter/Miljo";
import { Sedan } from "@/komponenter/Sedan";
import { Texter } from "@/komponenter/Texter";
import { allaSkor } from "@/lib/butik";
import { urval } from "@/lib/kort";
import { sidmeta } from "@/lib/meta";
import { Platstext, Studio } from "@/verktyg/Studio";
import s from "@/verktyg/Studio.module.css";
import css from "@/verktyg/Verktyg.module.css";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[locale]/studion">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as "sv", namespace: "studion" });
  return sidmeta((await params).locale, t("titel"), t("beskrivning"), "/studion", "/bilder/studio.webp");
}

const galleri = [
  { plats: "kontor", src: "/bilder/kontor.webp", lage: "70% 80%" },
  { plats: "sno", src: "/bilder/underlag-sno.webp", lage: "55% 70%" },
  { plats: "kullersten", src: "/bilder/underlag-kullersten.webp", lage: "55% 70%" },
  { plats: "dansgolv", src: "/bilder/dans.webp", lage: "70% 80%" },
] as const;

export default async function Studion({ params }: PageProps<"/[locale]/studion">) {
  const locale = (await params).locale as "sv" | "en";
  setRequestLocale(locale);
  const [t, skor] = await Promise.all([getTranslations("studion"), allaSkor(locale).then((s) => blanda(s))]);
  /* Skor med 3D-modell ligger först. Finns det ingen lovar sidan inte att skon går att vrida. */
  const tre = skor.filter((x) => x.modell);
  const sort = tre.length ? "stall" : "prova";
  return (
    <Texter namn={["studion"]}>
      <Miljo bild="studio" hel smal>
        <h1 className="hero-rubrik">{t(`topp.${sort}.rubrik`)}</h1>
        <p className="ingress">{t(`topp.${sort}.ingress`)}</p>
        <a href="#stall" className="knapp">{t(`topp.${sort}.borja`)}</a>
      </Miljo>
      <div className={`innehall ${css.under}`} id="stall">
        <Studio {...urval([...tre, ...skor.filter((x) => !x.modell)])}><Foto src="/bilder/studio.webp" alt="" fill sizes="(min-width: 900px) 160vw, 300vw" quality={86} /></Studio>
      </div>
      <section className={`innehall ${css.under}`} aria-labelledby="platser">
        <div className={css.topp}>
          <h2 className="rubrik" id="platser">{t("galleriRubrik")}</h2>
          <Platstext />
        </div>
        <div className={s.galleri}>
          {galleri.map(({ plats, src, lage }) => (
            <figure key={plats}>
              <Foto src={src} alt={t(`galleriAlt.${plats}`)} fill sizes="(min-width: 900px) 70vw, 134vw" quality={86} style={{ objectPosition: lage }} />
              <figcaption>{t(`platser.${plats}`)}</figcaption>
            </figure>
          ))}
        </div>
        <p className="liten tyst">{t("galleriMarkning")}</p>
      </section>
      <Sedan fran="studion" />
    </Texter>
  );
}
