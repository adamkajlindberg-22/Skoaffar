import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Foto } from "@/komponenter/Foto";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { guidenamn, innehall, type Guidenamn } from "@/innehall";
import { Miljo } from "@/komponenter/Miljo";
import miljo from "@/komponenter/Miljo.module.css";
import { sidmeta } from "@/lib/meta";
import { Avsnitt } from "@/text/Stycke";
import css from "@/text/Text.module.css";

type Props = PageProps<"/[locale]/guider/[guide]">;
export const generateStaticParams = () => guidenamn.map((guide) => ({ guide }));
export const dynamicParams = false;

const hitta = (locale: string, namn: string) => (guidenamn.includes(namn as Guidenamn) ? innehall(locale).guider[namn as Guidenamn] : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, guide } = await params;
  const g = hitta(locale, guide);
  return g ? sidmeta((await params).locale, g.titel, g.beskrivning, { pathname: "/guider/[guide]", params: { guide } }, g.bild) : {};
}

export default async function Guidesida({ params }: Props) {
  const { locale, guide } = await params;
  setRequestLocale(locale as "sv");
  const g = hitta(locale, guide);
  if (!g) notFound();
  const t = await getTranslations("textsidor");
  const { guider } = innehall(locale);
  const andra = guidenamn.filter((n) => n !== guide).slice(0, 2);
  const topp = <><h1 className="hero-rubrik">{g.rubrik}</h1><p className="ingress">{g.ingress}</p></>;
  return (
    <article>
      {g.miljo ? <Miljo bild={g.miljo} hel>{topp}</Miljo> : (
        <section className={`${miljo.miljo} ${miljo.hel}`} data-miljo="mork">
          <div className={miljo.bild}><Foto src={g.bild} alt={g.alt} fill priority sizes="max(100vw, 120vh)" quality={86} /></div>
          <div className={miljo.text}><div className="innehall">{topp}</div></div>
        </section>
      )}
      <div className={`innehall ${css.under}`}>
        <Avsnitt delar={g.delar} etikett={t("paSidan")} />
        <div className={css.vidare}><Link className="knapp" href={g.vidare.href}>{g.vidare.text}</Link><Link className="textknapp" href="/guider">{t("guider.alla")}</Link></div>
        <section className={css.guider} aria-label={t("guider.fler")}>
          {andra.map((n) => (
            <Link key={n} className={css.guide} data-par href={{ pathname: "/guider/[guide]", params: { guide: n } }}>
              <div className={css.bild}><Foto src={guider[n].bild} alt="" fill quality={86} sizes="(min-width: 900px) 50vw, 100vw" /></div>
              <h2 className="mellan">{guider[n].titel}</h2>
            </Link>
          ))}
        </section>
      </div>
    </article>
  );
}
