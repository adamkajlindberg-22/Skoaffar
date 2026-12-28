import type { Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { Foto } from "@/komponenter/Foto";
import { Link } from "@/i18n/navigation";
import { verktygsgrupper, verktygsvag, type Verktygsgrupp } from "@/lib/verktygen";
import css from "./Verktygen.module.css";

const foton: Record<Verktygsgrupp, [src: string, fokus: string]> = {
  hitta: ["/bilder/fotpass.webp", "62% 40%"],
  prova: ["/bilder/provrunda.webp", "72% 78%"],
  ha: ["/bilder/skovard.webp", "62% 60%"],
};

/** Alla verktyg, i den ordning man behöver dem: hitta, prova hemma och ha dem länge. */
export function Verktygen({ sko }: { /** Skon som ställs på golvet. */ sko: Pick<Sko, "kategori" | "handle"> | undefined }) {
  const t = useTranslations();
  return (
    <section className={css.scen} aria-labelledby="verktygen">
      <div className={`innehall ${css.topp}`}>
        <h2 id="verktygen" className="rubrik">{t("start.verktyg.rubrik")}</h2>
        <div className={css.sida}>
          <p className="ingress">{t("start.verktyg.text")}</p>
          <Link href="/verktyg" className="knapp knapp-ram">{t("start.verktyg.alla")}</Link>
        </div>
      </div>
      <div className={css.tre}>
        {(Object.keys(foton) as Verktygsgrupp[]).map((g) => (
          <section key={g} aria-labelledby={`start-${g}`}>
            <div className={css.bild}><Foto src={foton[g][0]} alt="" fill sizes="(min-width: 900px) 60vw, 100vw" quality={86} style={{ objectPosition: foton[g][1] }} /></div>
            <div className={css.text}>
              <h3 id={`start-${g}`} className="mellan">{t(`verktyg.grupp.${g}`)}</h3>
              <ul>
                {verktygsgrupper[g].map((n) => {
                  const vag = verktygsvag(n, sko);
                  return vag && <li key={n}><Link href={vag}><span className="stark">{t(`verktyg.${n}.namn`)}</span><span>{t(`verktyg.${n}.text`)}</span></Link></li>;
                })}
              </ul>
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
