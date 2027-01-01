import { vaggplatser, vaggplatserHog, type Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { Konstbild } from "@/komponenter/Konstbild";
import { Tillfallen } from "@/komponenter/Tillfallen";
import { Link } from "@/i18n/navigation";
import { sorterI } from "@/lib/sorter";
import css from "./Skovaggen.module.css";

/** Väggen visar tio sorter. Har butiken färre än så här lovar den för mycket, och då börjar sidan med skorna i stället. */
const MINST = 5;

/** Scen 2. Hela utbudet på en vägg, och sedan platserna man ska gå på. Namnen står på hyllkanten som i en skobutik. Telefonen får en stående vägg, så att alla sorter syns på en gång. */
export function Skovaggen({ skor }: { skor: Pick<Sko, "kategori" | "material">[] }) {
  const t = useTranslations();
  const finns = sorterI(skor);
  if (finns.length < MINST) return null;
  const gummi = skor.some((s) => s.material.ovandel === "gummi");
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
          <Konstbild telefon bred={{ src: "/bilder/skovagg.webp", b: 5120, h: 2880 }} hog={{ src: "/bilder/skovagg-telefon.webp", b: 2160, h: 2729 }} alt={t("start.skovaggen.alt")} sizes="100vw" />
          {([["bred", vaggplatser], ["hog", vaggplatserHog]] as const).map(([vy, alla]) => (
            <ul key={vy} className={css[vy]}>
              {alla.filter((p) => finns.includes(p.sort) && (!p.gummi || gummi)).map((p) => (
                <li key={p.sort + p.gummi} style={{ left: `${p.x}%`, width: `${p.b}%`, top: `${p.y}%`, height: `${p.h}%` }}>
                  <Link href={{ pathname: "/skor/[kategori]", params: { kategori: p.sort }, ...(p.gummi && { query: { material: "gummi" } }) }}><span>{p.gummi ? t("start.skovaggen.gummistovlar") : t(`kategori.${p.sort}`)}</span></Link>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <nav className={css.gora} aria-labelledby="tillfallen">
        <div className={`innehall ${css.topp}`}>
          <h2 id="tillfallen" className="rubrik">{t("meny.tillfallen")}</h2>
          <p className="ingress">{t("meny.tillfallenText")}</p>
        </div>
        <Tillfallen />
      </nav>
    </section>
  );
}
