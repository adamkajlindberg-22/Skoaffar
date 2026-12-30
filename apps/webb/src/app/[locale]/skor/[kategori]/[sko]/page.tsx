import { liknar, plaggTill, plaggton, latt, type Helsko, type Sko } from "@kardua/shopify";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Beskrivning } from "@/komponenter/Beskrivning";
import { Foto } from "@/komponenter/Foto";
import { notFound } from "next/navigation";
import { Bildyta } from "@/butik/Bildyta";
import { Kopruta } from "@/butik/Kopruta";
import { Golvknapp } from "@/butik/Golvet";
import { Horsteg } from "@/butik/Horsteg";
import { Liknande, Senast, Vardval } from "@/butik/Under";
import { getPathname, Link } from "@/i18n/navigation";
import { fokusFor } from "@/lib/fokus";
import { Texter } from "@/komponenter/Texter";
import { allaSkor, allVard, enSko, medNarbilder } from "@/lib/butik";
import { kort } from "@/lib/kort";
import { sidmeta, skotitel } from "@/lib/meta";
import { produktdata } from "@/lib/produktdata";
import { fokusera, ryms } from "@/lib/vitbild";
import { Tyg } from "@/verktyg/Tyg";
import css from "./sida.module.css";
import { rada, skrivTal } from "@/lib/form";

export const revalidate = 600;

type Props = PageProps<"/[locale]/skor/[kategori]/[sko]">;

export const generateStaticParams = async () => (await allaSkor("sv")).map((s) => ({ kategori: s.kategori, sko: s.handle }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, sko: handle } = await params;
  const sko = await enSko(locale as "sv", handle);
  if (!sko) return {};
  return sidmeta((await params).locale, skotitel(sko.namn, sko.rubrik[locale as "sv"]), sko.beskrivning[locale as "sv"] || sko.rubrik[locale as "sv"], { pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: handle } }, sko.bilder.par);
}

export default async function Produkt({ params }: Props) {
  const p = await params;
  const locale = p.locale as "sv" | "en";
  setRequestLocale(locale);
  const [hittad, alla, vard, t] = await Promise.all([enSko(locale, p.sko), allaSkor(locale), allVard(locale), getTranslations()]);
  if (!hittad || hittad.kategori !== p.kategori) notFound();
  const sko = await medNarbilder(hittad);

  const syskon = alla.filter((s) => sko.syskon.includes(s.handle));
  const farger = [sko, ...syskon].map((s: Sko) => ({ handle: s.handle, kategori: s.kategori, namn: s.namn, farg: s.farg, dag: s.bilder.dag, vald: s.handle === sko.handle, slut: !s.storlekar.some((x) => x.iLager) }));
  const varor = sko.skovard.flatMap((h) => vard.find((v) => v.handle === h) ?? []);
  const liknande = liknar<Sko>(sko, alla).filter((s) => s.storlekar.some((x) => x.iLager));
  /* Två eller tre egna närbilder med text går från kant till kant under skon. Leverantörens foton bläddrar man bland i stället. */
  const band = sko.bilder.nara.length > 1 && sko.bilder.nara.length <= 3 && sko.bilder.nara.every((b) => !b.vitt && b.src.startsWith("/"));
  const motiv = sko.bilder.motiv?.par;
  const hemma = sko.bilder.par !== sko.bilder.kort && (!motiv || ryms(motiv, 0.5) > 0.55) ? sko.bilder.par : null;
  const hemfokus = !hemma ? "50% 70%" : motiv ? `${fokusera(motiv, 0.5).split(" ")[0]} ${fokusera(motiv, 1.8).split(" ")[1]}` : fokusFor(sko);
  const bas = process.env.KARDUA_ADRESS ?? "";
  const adress = (href: Parameters<typeof getPathname>[0]["href"]) => `${bas}${getPathname({ locale, href })}`;
  const lager = (m: Sko["material"]["ovandel"]) => (m === "gummi" ? t("produkt.annatGummi") : t(`material.${m ?? "saknas"}`));
  const rader: [string, string][] = [
    [t("produkt.ovandel"), lager(sko.material.ovandel)],
    [t("start.isar.foder"), lager(sko.material.foder)],
    [t("start.isar.yttersula"), lager(sko.material.yttersula)],
    [t("butik.klack"), sko.klackMm === null ? t("jamfor.saknas") : `${sko.klackMm} mm`],
    [t("produkt.gjordFor"), rada([...sko.underlag.map((u) => t(`underlag.${u}`)), ...sko.vader.map((v) => t(`vader.${v}`))]) || t("jamfor.saknas")],
  ];
  const kontakt = (k: Helsko["tillverkare"]) => (k ? `${k.namn}, ${k.adress}, ${k.epost}` : t("produkt.saknasUppgift"));

  return (
    <Texter namn={["produkt", "farg", "golvet"]}>
      {!sko.exempel && bas && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(produktdata(sko, locale, adress({ pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle } }), [{ namn: t("butik.rubrik"), adress: adress("/skor") }, { namn: t(`kategori.${sko.kategori}`), adress: adress({ pathname: "/skor/[kategori]", params: { kategori: sko.kategori } }) }])).replace(/</g, "\\u003c") }} />}
      <article className={css.produkt}>
        <Bildyta sko={{ handle: sko.handle, namn: sko.namn, alt: sko.alt, bilder: sko.bilder, modell: sko.modell, typ: sko.typ }} foton={band ? [] : sko.bilder.nara} familj={farger.map((f) => f.handle).sort()[0]!} />
        <div className={css.text}>
          <Kopruta sko={latt(sko)} farger={farger} />
          <Beskrivning text={sko.beskrivning[locale]} mer={t("produkt.lasMer")} />
          <dl className={css.fakta}>{rader.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <Horsteg underlag={sko.underlag} />
          {sko.farg && (
            <section className={css.gartill}>
              <h2 className="mellan">{t("matcha.gartill")}</h2>
              <ul>{plaggTill(sko.farg).slice(0, 6).map((p) => <li key={p}><Link href={{ pathname: "/matcha", query: { farg: p } }}><Tyg ton={plaggton[p]} />{t(`matcha.plagg.${p}`)}</Link></li>)}</ul>
              <Link href="/matcha" className="textknapp">{t("matcha.gartillFler")}</Link>
            </section>
          )}
          <Vardval varor={varor} />
        </div>
      </article>
      {band && (
        <section className={css.nara} aria-label={t("produkt.nara", { namn: sko.namn })}>
          {sko.bilder.nara.map((b) => (
            <figure key={b.src}>
              <div><Foto src={b.src} alt="" fill sizes="(min-width: 900px) 34vw, 100vw" quality={86} /></div>
              {b.text[locale] && <figcaption>{b.text[locale]}</figcaption>}
            </figure>
          ))}
        </section>
      )}
      <section className={css.prova}>
        {/* Leverantörens miljöfoto visas bara när skon får plats även på telefonen. Annars visas golvet i vår egen studio. */}
        <Foto src={hemma ?? "/bilder/studio.webp"} alt="" fill sizes="max(100vw, 120vh)" quality={86} style={{ objectPosition: hemfokus }} />
        <div className="innehall">
          <h2 className="rubrik">{t("produkt.provaRubrik")}</h2>
          <p className="ingress">{t(sko.modell ? "produkt.provaText" : "produkt.provaTextFoto")}</p>
          <div className={css.knappar}>
            {sko.modell && <Golvknapp className="knapp" />}
            <Link href={{ pathname: "/studion", query: { sko: sko.handle } }} className={sko.modell ? "knapp knapp-ram" : "knapp"}>{t("produkt.prova")}</Link>
            <Link href={{ pathname: "/jamfor", query: { a: sko.handle } }} className="knapp knapp-ram">{t("produkt.jamfor")}</Link>
          </div>
        </div>
      </section>
      <section className={`innehall ${css.mer}`}>
        <div id="omdomen">
          <h2 className="mellan">{t("produkt.omdomen")}</h2>
          <p>{sko.omdomen ? t("produkt.snitt", { snitt: skrivTal(sko.omdomen.snitt, locale), antal: sko.omdomen.antal }) : t("produkt.ingaOmdomen")}</p>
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
      <Liknande skor={liknande.slice(0, 24).map(kort)} />
      <Senast handle={sko.handle} hoppa={sko.syskon} />
    </Texter>
  );
}
