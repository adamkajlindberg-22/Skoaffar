"use client";

import type { Korgrad } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { leveransdag, visaDag, visaPris } from "@/lib/form";
import { andraAntal, kopforrad, korgforrad, useKorg } from "@/lib/korg";
import css from "./Korglada.module.css";
import { Ruta } from "./Ruta";
import { Tradning } from "./Snore";

const stang = () => korgforrad.skriv((k) => ({ ...k, oppen: false }));

export function Korglada() {
  const t = useTranslations("korg");
  const { oppen } = useKorg();
  return <Ruta oppen={oppen} stang={stang} rubrik={t("rubrik")}><Korginnehall vidLank={stang} /></Ruta>;
}

/** Samma sko i två storlekar? Då är kunden osäker, och vi hjälper hellre än att skicka två par. */
const dubbel = (rader: Korgrad[]) => rader.find((r) => r.eu && rader.some((x) => x !== r && x.handle === r.handle && x.eu !== r.eu));

export function Korginnehall({ vidLank }: { vidLank?: () => void }) {
  const t = useTranslations("korg");
  const sprak = useLocale() as "sv" | "en";
  const { korg, jobbar, fel, hamtad } = useKorg();
  const rader = korg?.rader ?? [];
  if (!hamtad && !korg) return <Tradning text={t("hamtar")} />;
  if (!rader.length) {
    return (
      <div className={css.tom}>
        {fel && <p className="fel" role="alert">{t("fel")}</p>}
        <p className="ingress">{t("tom")}</p>
        <Link href="/skor" className="knapp" onClick={vidLank}>{t("seSkor")}</Link>
      </div>
    );
  }
  const osaker = dubbel(rader);
  const leverantorer = new Set(rader.map((r) => r.leverantor)).size;
  return (
    <div className={css.korg} aria-busy={jobbar}>
      <ul className={css.rader}>
        {rader.map((r) => (
          <li key={r.id}>
            <div className={css.bild}>{r.bild && <Image src={r.bild} alt="" fill sizes="110px" />}</div>
            <div className={css.om}>
              <p className="stark">{r.namn}{r.eu && `, ${String(r.eu).replace(".", ",")}`}</p>
              <p className="liten tyst">{r.detalj[sprak]}</p>
              {r.leveransdagar[1] > 0 && <p className="liten">{t("hosDig", { dag: visaDag(leveransdag(r.leveransdagar[1]), sprak) })}</p>}
              <div className={css.antal}>
                <button type="button" onClick={() => andraAntal(r.id, r.antal - 1)} disabled={jobbar} aria-label={r.antal > 1 ? t("farre", { namn: r.namn }) : t("taBort", { namn: r.namn })}>−</button>
                <span aria-live="polite">{r.antal}</span>
                <button type="button" onClick={() => andraAntal(r.id, r.antal + 1)} disabled={jobbar} aria-label={t("fler", { namn: r.namn })}>+</button>
              </div>
            </div>
            <p className={css.pris}>{visaPris({ ...r.pris, belopp: r.pris.belopp * r.antal }, sprak)}</p>
          </li>
        ))}
      </ul>
      {osaker && (
        <p className={css.hjalp}>{t("tvaStorlekar")} <Link href="/fotpasset" onClick={vidLank}>{t("valjStorlek")}</Link></p>
      )}
      {leverantorer > 1 && <p className="liten tyst">{t("fleraPaket", { antal: leverantorer })}</p>}
      {fel && <p className="fel" role="alert">{t("fel")}</p>}
      <div className={css.summa}>
        <p><span>{t("summa")}</span><b>{visaPris(korg!.summa, sprak)}</b></p>
        <p className="liten tyst">{t("moms")}</p>
        {korg!.kassa
          ? <a className="knapp knapp-full" href={korg!.kassa} onClick={() => kopforrad.skriv({ rader, klara: [] })}>{t("tillKassan")}</a>
          : <><button type="button" className="knapp knapp-full" disabled>{t("tillKassan")}</button><p className="liten">{t("exempel")}</p></>}
        <p className="liten tyst">{t("oppetKop")}</p>
      </div>
    </div>
  );
}
