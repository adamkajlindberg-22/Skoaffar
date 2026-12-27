import type { Sko } from "@kardua/shopify";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Bildyta } from "@/butik/Bildyta";
import { Kopruta } from "@/butik/Kopruta";
import { Horsteg } from "@/butik/Horsteg";
import { Liknande, Vardval } from "@/butik/Under";
import { getPathname, Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { parfokus, type Kortsko } from "@/komponenter/Skokort";
import { Texter } from "@/komponenter/Texter";
import { allaSkor, allVard, enSko } from "@/lib/butik";
import { sidmeta } from "@/lib/meta";
import css from "./sida.module.css";

export const revalidate = 600;

type Props = PageProps<"/[locale]/skor/[kategori]/[sko]">;

export const generateStaticParams = async () => (await allaSkor("sv")).map((s) => ({ kategori: s.kategori, sko: s.handle }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, sko: handle } = await params;
  const sko = await enSko(locale as "sv", handle);
  if (!sko) return {};
  return sidmeta(`${sko.namn}, ${sko.rubrik[locale as "sv"]}`, sko.beskrivning[locale as "sv"], { pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: handle } }, sko.bilder.par);
}

const kort = ({ handle, namn, kategori, typ, alt, pris, forePris, storlekar, granser, bilder, exempel }: Sko): Kortsko => ({ handle, namn, kategori, typ, alt, pris, forePris, storlekar, granser, bilder, exempel });

/** Uppgifter för sökmotorer. Bara riktiga skor, och bara sådant leverantören har lämnat. */
function produktdata(sko: Sko, locale: "sv" | "en") {
  const adress = `${process.env.KARDUA_ADRESS ?? ""}${getPathname({ locale: locale as (typeof routing.locales)[number], href: { pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle } } })}`;
  return {
    "@context": "https://schema.org", "@type": "ProductGroup", name: sko.namn, description: sko.beskrivning[locale], url: adress, image: [sko.bilder.dag], productGroupID: sko.handle, variesBy: ["https://schema.org/size"],
    hasVariant: sko.storlekar.map((s) => ({
      "@type": "Product", name: `${sko.namn} ${s.eu}`, size: `EU ${s.eu}`,
      ...(s.matt ? { additionalProperty: [{ "@type": "PropertyValue", name: locale === "sv" ? "Innermått, längd" : "Inner length", value: s.matt.inreLangd, unitCode: "MMT" }] } : {}),
      offers: { "@type": "Offer", price: sko.pris.belopp, priceCurrency: sko.pris.valuta, availability: `https://schema.org/${s.iLager ? "InStock" : "OutOfStock"}`, url: adress },
    })),
  };
}

export default async function Produkt({ params }: Props) {
  const p = await params;
  const locale = p.locale as "sv" | "en";
  setRequestLocale(locale);
  const [sko, alla, vard, t] = await Promise.all([enSko(locale, p.sko), allaSkor(locale), allVard(locale), getTranslations()]);
  if (!sko || sko.kategori !== p.kategori) notFound();

  const syskon = alla.filter((s) => sko.syskon.includes(s.handle));
  const farger = [sko, ...syskon].map((s) => ({ handle: s.handle, kategori: s.kategori, namn: s.namn, farg: s.farg, vald: s === sko }));
  const varor = sko.skovard.flatMap((h) => vard.find((v) => v.handle === h) ?? []);
  const liknande = alla.filter((s) => s !== sko).sort((a, b) => Number(b.kategori === sko.kategori) - Number(a.kategori === sko.kategori) || Math.abs(a.pris.belopp - sko.pris.belopp) - Math.abs(b.pris.belopp - sko.pris.belopp));
  const lager = (m: Sko["material"]["ovandel"]) => (m === "gummi" ? t("produkt.annatGummi") : t(`material.${m ?? "saknas"}`));
  const rader: [string, string][] = [
    [t("produkt.ovandel"), lager(sko.material.ovandel)],
    [t("start.isar.foder"), lager(sko.material.foder)],
    [t("start.isar.yttersula"), lager(sko.material.yttersula)],
    [t("butik.klack"), sko.klackMm === null ? t("jamfor.saknas") : `${sko.klackMm} mm`],
    [t("produkt.gjordFor"), [...sko.underlag.map((u) => t(`underlag.${u}`)), ...sko.vader.map((v) => t(`vader.${v}`))].join(", ") || t("jamfor.saknas")],
  ];
  const kontakt = (k: Sko["tillverkare"]) => (k ? `${k.namn}, ${k.adress}, ${k.epost}` : t("produkt.saknasUppgift"));

  return (
    <Texter namn={["produkt", "farg"]}>
      {!sko.exempel && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(produktdata(sko, locale)).replace(/</g, "\\u003c") }} />}
      <article className={css.produkt}>
        <Bildyta sko={{ handle: sko.handle, namn: sko.namn, alt: sko.alt, bilder: sko.bilder, modell: sko.modell, typ: sko.typ }} />
        <div className={css.text}>
          <Kopruta sko={sko} farger={farger} />
          <p className="ingress">{sko.beskrivning[locale]}</p>
          <dl className={css.fakta}>{rader.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <Horsteg underlag={sko.underlag} />
          <Vardval varor={varor} />
        </div>
      </article>
      <section className={css.prova}>
        <Image src={sko.bilder.par} alt="" fill sizes="max(100vw, 120vh)" quality={86} style={{ objectPosition: parfokus[sko.kategori] }} />
        <div className="innehall">
          <h2 className="rubrik">{t("produkt.provaRubrik")}</h2>
          <p className="ingress">{t("produkt.provaText")}</p>
          <div className={css.knappar}>
            <Link href={{ pathname: "/studion", query: { sko: sko.handle } }} className="knapp">{t("produkt.prova")}</Link>
            <Link href={{ pathname: "/jamfor", query: { a: sko.handle } }} className="knapp knapp-ram">{t("produkt.jamfor")}</Link>
          </div>
        </div>
      </section>
      <section className={`innehall ${css.mer}`}>
        <div>
          <h2 className="mellan">{t("produkt.omdomen")}</h2>
          <p>{t("produkt.ingaOmdomen")}</p>
        </div>
        <div>
          <h2 className="mellan">{t("produkt.tillverkare")}</h2>
          <dl className={css.fakta}>
            <div><dt>{t("produkt.tillverkadAv")}</dt><dd>{kontakt(sko.tillverkare)}</dd></div>
            <div><dt>{t("produkt.ansvarig")}</dt><dd>{kontakt(sko.ansvarigEu)}</dd></div>
          </dl>
          {sko.exempel && <p className="liten tyst">{t("gemensamt.exempel")} {t("produkt.exempelTillverkare")}</p>}
        </div>
      </section>
      <Liknande skor={liknande.slice(0, 7).map(kort)} />
    </Texter>
  );
}
