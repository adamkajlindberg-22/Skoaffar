import { vaggplatser, type Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { Foto } from "@/komponenter/Foto";
import { Link } from "@/i18n/navigation";
import { sorterI, tillfallen } from "@/lib/sorter";
import css from "./Skovaggen.module.css";

/** Väggen visar tio sorter. Har butiken färre än så här lovar den för mycket, och då börjar sidan med skorna i stället. */
const MINST = 5;

/** Scen 2. Hela utbudet på en vägg. Namnen står på hyllkanten som i en skobutik, och varje sort går att trycka på. */
export function Skovaggen({ skor }: { skor: Pick<Sko, "kategori" | "material">[] }) {
  const t = useTranslations();
  const finns = sorterI(skor);
  if (finns.length < MINST) return null;
  const gummi = skor.some((s) => s.material.ovandel === "gummi");
  const platser = vaggplatser.filter((p) => finns.includes(p.sort) && (!p.gummi || gummi));
  const vag = (p: (typeof platser)[number]) => ({ pathname: "/skor/[kategori]", params: { kategori: p.sort }, ...(p.gummi && { query: { material: "gummi" } }) }) as const;
  const namn = (p: (typeof platser)[number]) => (p.gummi ? t("start.skovaggen.gummistovlar") : t(`kategori.${p.sort}`));
  return (
    <section className={css.scen} aria-labelledby="skovaggen">
      <div className={`innehall ${css.topp}`}>
        <h2 id="skovaggen" className="rubrik">{t("start.skovaggen.rubrik")}</h2>
        <div className={css.text}>
          <p className="ingress">{t(gummi && finns.includes("pumps") ? "start.skovaggen.text" : "start.skovaggen.textKort")}</p>
          <Link href="/skor" className="knapp knapp-ram">{t("start.skovaggen.alla", { antal: skor.length })}</Link>
        </div>
      </div>
      <div className={css.ram}>
        <div className={css.vagg}>
          <Foto src="/bilder/skovagg.webp" alt={t("start.skovaggen.alt")} fill sizes="max(100vw, 64rem)" quality={86} />
          <ul>
            {platser.map((p) => (
              <li key={p.sort + p.gummi} style={{ left: `${p.x}%`, width: `${p.b}%`, top: `${p.y}%`, height: `${p.h}%` }}>
                <Link href={vag(p)}><span>{namn(p)}</span></Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* På telefonen syns bara en del av väggen. Här står allt som finns på den. */}
      <nav className={`innehall ${css.tillfallen} ${css.sorter}`} aria-labelledby="sorterna">
        <h3 id="sorterna" className="stark">{t("start.skovaggen.sorter")}</h3>
        <ul>{platser.map((p) => <li key={p.sort + p.gummi}><Link href={vag(p)}>{namn(p)}</Link></li>)}</ul>
      </nav>
      <nav className={`innehall ${css.tillfallen}`} aria-labelledby="tillfallen">
        <h3 id="tillfallen" className="stark">{t("meny.tillfallen")}</h3>
        <ul>{tillfallen.map((n) => <li key={n}><Link href={{ pathname: "/skor", query: { q: t(`meny.tillfalle.${n}.sok`) } }}>{t(`meny.tillfalle.${n}.namn`)}</Link></li>)}</ul>
      </nav>
    </section>
  );
}
