import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { EnkelVag } from "@/i18n/routing";
import { Avslut } from "./Avslut";
import { Ordmarke } from "./Ordmarke";
import css from "./Sidfot.module.css";
import { Sprakval } from "./Sprakval";
import { Rosett } from "./Snore";

const spalter: { namn: "handla" | "verktyg" | "hjalp" | "kardua"; lankar: [EnkelVag, string][] }[] = [
  { namn: "handla", lankar: [["/skor", "meny.skor"], ["/skovard", "meny.skovard"], ["/varukorg", "meny.varukorg"], ["/konto", "meny.konto"]] },
  { namn: "hjalp", lankar: [["/frakt-och-retur", "sidfot.frakt"], ["/angra", "sidfot.angra"], ["/reklamation", "sidfot.reklamation"], ["/kundservice", "sidfot.kundservice"], ["/guider", "sidfot.guider"]] },
  { namn: "verktyg", lankar: [["/verktyg", "sidfot.allaVerktyg"], ["/hjalp-mig-valja", "sidfot.valj"], ["/fotpasset", "sidfot.fotpasset"], ["/skorontgen", "meny.rontgen"], ["/matcha", "sidfot.matcha"], ["/provrundan", "sidfot.provrundan"], ["/skohyllan", "meny.hyllan"], ["/fraga", "meny.fraga"]] },
  { namn: "kardua", lankar: [["/om-oss", "sidfot.om"], ["/kopvillkor", "sidfot.villkor"], ["/integritet", "sidfot.integritet"], ["/kakor", "sidfot.kakor"], ["/tillganglighet", "sidfot.tillganglighet"]] },
];

/** Vägarna vidare. På startsidan är det scen 7: snöret knyter en rosett och loggan står stor. */
export async function Sidfot() {
  const t = await getTranslations();
  return (
    <footer className={css.fot} data-ljus="rontgen" aria-label={t("sidfot.namn")}>
      <div className="innehall">
        <Avslut>
          <div className={css.rosett}>
            <p className="rubrik">{t("start.rosett.rubrik")}</p>
            <Rosett />
          </div>
          <Ordmarke stor />
        </Avslut>
        <div className={css.spalter}>
          {spalter.map(({ namn, lankar }) => (
            <nav key={namn} data-spalt={namn} aria-label={t(`sidfot.${namn}`)}>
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
