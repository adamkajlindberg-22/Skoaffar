"use client";

import type { Korgrad, Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { Link } from "@/i18n/navigation";
import { Rosett } from "@/komponenter/Snore";
import { leveransdag, visaDag } from "@/lib/form";
import { franButik } from "@/lib/hylla";
import { kopforrad, useKorg } from "@/lib/korg";
import { laggPaHyllan } from "@/lib/kund";
import { useForrad } from "@/lib/lager";
import css from "./Verktyg.module.css";

/** Efter kassan. Skorna ställs på hyllan med texten "På väg". */
export function Tack({ skor }: { skor: Sko[] }) {
  const t = useTranslations("tack");
  const sprak = useLocale();
  const { korg, hamtad } = useKorg();
  const { rader, klara } = useForrad(kopforrad);
  /* Shopify tömmer korgen när köpet är betalt. Först då vet vi att kassan blev klar. */
  const betalt = hamtad && !korg?.rader.length && rader.length > 0;
  useEffect(() => {
    if (!betalt) return;
    for (const r of rader) {
      const sko = r.eu ? skor.find((s) => s.handle === r.handle) : undefined;
      if (sko) laggPaHyllan({ ...franButik(sko, r.eu), pris: r.pris.belopp, paVag: true });
    }
    kopforrad.skriv({ rader: [], klara: rader });
  }, [betalt, rader, skor]);
  const kopta: Korgrad[] = betalt ? rader : klara;
  const senast = Math.max(0, ...kopta.map((r) => r.leveransdagar?.[1] ?? 0));
  return (
    <div className={`innehall ${css.under}`}>
      <div className={css.tva}>
        <div className={css.hog}>
          {kopta.length ? (
            <>
              <h2 className="mellan">{t("paVag", { skor: kopta.map((r) => r.namn).join(", ") })}</h2>
              {senast > 0 && <p className="ingress">{t("hosDig", { dag: visaDag(leveransdag(senast), sprak) })}</p>}
              <p>{t("ingress")} {t("hyllan")}</p>
            </>
          ) : <><h2 className="mellan">{t("tomt")}</h2><p>{t("tomtText")}</p></>}
          <div className={css.rad}>
            <Link href="/skohyllan" className="knapp">{t("tillHyllan")}</Link>
            {kopta.length > 0 && <Link href="/provrundan" className="textknapp">{t("prova")}</Link>}
            <Link href="/kundservice" className="textknapp">{t("hjalp")}</Link>
          </div>
        </div>
        <Rosett />
      </div>
    </div>
  );
}
