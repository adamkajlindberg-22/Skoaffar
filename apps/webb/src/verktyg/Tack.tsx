"use client";

import type { Korgrad } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { Link } from "@/i18n/navigation";
import { Rosett } from "@/komponenter/Snore";
import { kortnamn, leveransdag, visaDag } from "@/lib/form";
import { franButik } from "@/lib/hylla";
import type { Skorna } from "@/lib/katalog";
import { kopforrad, useKorg } from "@/lib/korg";
import { laggPaHyllan } from "@/lib/kund";
import { useArKlient, useForrad } from "@/lib/lager";
import { medSkor } from "./medSkor";
import css from "./Verktyg.module.css";

/** Det som just har köpts. En betald korg finns inte längre hos Shopify. Först då vet vi att kassan blev klar. */
function useKopta() {
  const { korg, hamtad } = useKorg();
  const { rader, klara } = useForrad(kopforrad);
  const betalt = hamtad && !korg?.rader.length && rader.length > 0;
  const kopta: Korgrad[] = betalt ? rader : klara;
  return { rader, betalt, kopta, inget: useArKlient() && hamtad && !kopta.length };
}

/** Rubriken håller sig på den vita väggen, till vänster om den blå sockeln. */
export function Tackrubrik() {
  const t = useTranslations("tack");
  return <h1 className="hero-rubrik" style={{ maxWidth: "5.7em" }}>{t(useKopta().inget ? "tomt" : "rubrik")}</h1>;
}

/** Efter kassan. Skorna ställs på hyllan med texten "På väg". */
export const Tack = medSkor(Tacket);

function Tacket({ skor, hela, fel }: Skorna) {
  const t = useTranslations("tack");
  const sprak = useLocale();
  const { rader, betalt, kopta } = useKopta();
  useEffect(() => {
    /* Skorna behövs för måtten och materialet, så vi väntar tills alla är här. */
    if (!betalt || !(hela || fel)) return;
    for (const r of rader) {
      if (!r.eu) continue;
      const sko = skor.find((s) => s.handle === r.handle);
      /* Har skon hunnit försvinna ur butiken ställs den på hyllan ändå, med det som stod i korgen. */
      laggPaHyllan({ ...(sko ? franButik(sko, r.eu) : { handle: r.handle, namn: r.namn.slice(0, 80), bild: r.bild, vitt: r.vitt ?? null, eu: r.eu }), pris: r.pris.belopp, paVag: true });
    }
    kopforrad.skriv({ rader: [], klara: rader });
  }, [betalt, rader, skor, hela, fel]);
  const senast = Math.max(0, ...kopta.map((r) => r.leveransdagar?.[1] ?? 0));
  return (
    <div className={`innehall ${css.under}`}>
      <div className={css.tva}>
        <div className={css.hog}>
          {kopta.length ? (
            <>
              <h2 className="mellan">{t("paVag", { skor: kopta.map((r) => kortnamn(r.namn)).join(", ") })}</h2>
              {senast > 0 && <p className="ingress">{t("hosDig", { dag: visaDag(leveransdag(senast), sprak) })}</p>}
              <p>{t("ingress")} {t("hyllan")}</p>
            </>
          ) : <p className="ingress">{t("tomtText")}</p>}
          <div className={css.rad}>
            <Link href="/skohyllan" className="knapp">{t("tillHyllan")}</Link>
            {kopta.length > 0 && <Link href="/provrundan" className="textknapp">{t("prova")}</Link>}
            <Link href="/kundservice" className="textknapp">{t("hjalp")}</Link>
          </div>
        </div>
        {/* Rosetten knyts när köpet är klart, inte innan. */}
        {kopta.length > 0 && <Rosett />}
      </div>
    </div>
  );
}
