import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { EnkelVag } from "@/i18n/routing";
import { Ordmarke } from "./Ordmarke";
import css from "./Sidfot.module.css";
import { Sprakval } from "./Sprakval";
import { Rosett } from "./Snore";

const spalter: { namn: "handla" | "verktyg" | "hjalp" | "kardua"; lankar: [EnkelVag, string][] }[] = [
  { namn: "handla", lankar: [["/skor", "meny.skor"], ["/skovard", "meny.skovard"], ["/varukorg", "meny.varukorg"], ["/konto", "meny.konto"]] },
  { namn: "verktyg", lankar: [["/verktyg", "sidfot.allaVerktyg"], ["/fotpasset", "sidfot.fotpasset"], ["/skorontgen", "meny.rontgen"], ["/studion", "meny.studion"], ["/fraga", "meny.fraga"], ["/skohyllan", "meny.hyllan"], ["/dagens-skor", "sidfot.dagens"], ["/packa", "sidfot.packa"], ["/snorningen", "sidfot.snorningen"], ["/svep", "sidfot.svep"], ["/jamfor", "sidfot.jamfor"]] },
  { namn: "hjalp", lankar: [["/frakt-och-retur", "sidfot.frakt"], ["/angra", "sidfot.angra"], ["/kundservice", "sidfot.kundservice"], ["/guider", "sidfot.guider"]] },
  { namn: "kardua", lankar: [["/om-oss", "sidfot.om"], ["/kopvillkor", "sidfot.villkor"], ["/integritet", "sidfot.integritet"], ["/kakor", "sidfot.kakor"], ["/tillganglighet", "sidfot.tillganglighet"]] },
];

/** Scen 7. Snöret knyter en rosett och loggan står stor. */
export async function Sidfot() {
  const t = await getTranslations();
  return (
    <footer className={css.fot} data-ljus="rontgen" aria-label={t("sidfot.namn")}>
      <div className="innehall">
        <div className={css.rosett}>
          <p className="rubrik">{t("start.rosett.rubrik")}</p>
          <Rosett />
        </div>
        <Ordmarke stor />
        <div className={css.spalter}>
          {spalter.map(({ namn, lankar }) => (
            <nav key={namn} aria-label={t(`sidfot.${namn}`)}>
              <h2>{t(`sidfot.${namn}`)}</h2>
              <ul>{lankar.map(([href, nyckel]) => <li key={href}><Link href={href}>{t(nyckel as "meny.skor")}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
        <Sprakval etikett={t("sidfot.sprak")} />
      </div>
    </footer>
  );
}
