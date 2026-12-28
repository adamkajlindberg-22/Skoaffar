import { vaggplatser, type Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { sorterI, tillfallen } from "@/lib/sorter";
import css from "./Skovaggen.module.css";

/** Scen 2. Hela utbudet på en vägg. Namnen står på hyllkanten som i en skobutik, och varje sort går att trycka på. */
export function Skovaggen({ skor }: { skor: Pick<Sko, "kategori" | "material">[] }) {
  const t = useTranslations();
  const finns = sorterI(skor);
  const gummi = skor.some((s) => s.material.ovandel === "gummi");
  return (
    <section className={css.scen} aria-labelledby="skovaggen">
      <div className={`innehall ${css.topp}`}>
        <h2 id="skovaggen" className="rubrik">{t("start.skovaggen.rubrik", { antal: finns.length })}</h2>
        <div className={css.text}>
          <p className="ingress">{t("start.skovaggen.text")}</p>
          <Link href="/skor" className="knapp knapp-ram">{t("start.skovaggen.alla", { antal: skor.length })}</Link>
        </div>
      </div>
      <div className={css.ram}>
        <div className={css.vagg}>
          <Image src="/bilder/skovagg.webp" alt={t("start.skovaggen.alt")} fill sizes="max(100vw, 64rem)" quality={86} />
          <ul>
            {vaggplatser.filter((p) => finns.includes(p.sort) && (!p.gummi || gummi)).map((p) => (
              <li key={p.sort + p.gummi} style={{ left: `${p.x}%`, width: `${p.b}%`, top: `${p.y}%`, height: `${p.h}%` }}>
                <Link href={{ pathname: "/skor/[kategori]", params: { kategori: p.sort }, ...(p.gummi && { query: { material: "gummi" } }) }}>
                  <span>{p.gummi ? t("start.skovaggen.gummistovlar") : t(`kategori.${p.sort}`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <nav className={`innehall ${css.tillfallen}`} aria-labelledby="tillfallen">
        <h3 id="tillfallen" className="stark">{t("meny.tillfallen")}</h3>
        <ul>{tillfallen.map((n) => <li key={n}><Link href={{ pathname: "/skor", query: { q: t(`meny.tillfalle.${n}.sok`) } }}>{t(`meny.tillfalle.${n}.namn`)}</Link></li>)}</ul>
      </nav>
    </section>
  );
}
