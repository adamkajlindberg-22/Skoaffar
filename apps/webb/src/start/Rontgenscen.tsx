"use client";

import { langstaFoten } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { Ogla } from "@/komponenter/Snore";
import { Uppifran } from "@/komponenter/Uppifran";
import type { Kortsko } from "@/lib/kort";
import { useFotpass } from "@/lib/kund";
import { doma, exempelfot, narmast } from "@/lib/passa";
import { piltangent } from "@/lib/rorelse";
import css from "./Rontgenscen.module.css";

/** Scen 2. Foten i skon, i mm. Räknar på kundens egna mått när de finns. */
export function Rontgenscen({ sko }: { sko: Kortsko }) {
  const t = useTranslations();
  const pass = useFotpass();
  const par = pass?.par ?? exempelfot;
  const { fot } = langstaFoten(par);
  const alla = sko.storlekar.filter((s) => s.matt);
  const bast = narmast(sko as Sko, par);
  const mitt = Math.min(Math.max(alla.indexOf(bast), 1), alla.length - 2);
  const tre = alla.slice(mitt - 1, mitt + 2);
  const [vald, valj] = useState<number | null>(null);
  const nu = tre.find((s) => s.eu === vald) ?? bast;
  const minsta = tre[0]!;
  /* Samma dom som på skons sida: både längden och bredden räknas. */
  const dom = (s: typeof nu) => doma(sko as Sko, s, par);
  const ord = (s: typeof nu) => t(`passning.${dom(s).passning}`, { storlek: s.eu });
  const { luft, sida } = dom(nu);
  const luftrad = luft < 0 ? t("passning.ingenLuft", { mm: -luft }) : t(!pass || sida === "lika" ? "passning.luftLika" : sida === "hoger" ? "passning.luftHoger" : "passning.luftVanster", { mm: luft });

  return (
    <section className={css.scen} data-ljus="rontgen">
      <div className={`innehall ${css.rutnat}`}>
        <figure className={css.bild}>
          <Uppifran fot={fot.langd} sko={dom(nu).storlek.inreLangd} storlek={nu.eu} />
          <figcaption className="liten tyst">
            {pass && `${t("start.rontgen.ditt", { mm: fot.langd })} `}{t("passning.ingenRontgen")}
          </figcaption>
        </figure>
        <div className={css.text}>
          <h2 className="rubrik">{ord(bast)}. {bast !== minsta && dom(minsta).passning !== dom(bast).passning && `${ord(minsta)}.`}</h2>
          <p className="ingress">{t("start.rontgen.text")}</p>
          <div className={css.val} role="radiogroup" aria-label={t("passning.storlek")} onKeyDown={piltangent}>
            {tre.map((s) => (
              <button key={s.eu} type="button" role="radio" aria-checked={s === nu} tabIndex={s === nu ? 0 : -1} onClick={() => valj(s.eu)}>
                {s.eu}
                <Ogla synlig={s === nu} />
              </button>
            ))}
          </div>
          <p className={css.dom} aria-live="polite">{!pass && `${t("passning.paExempel", { mm: fot.langd })} `}{ord(nu)}. {luftrad}</p>
          {pass ? <Link href="/skor" className="knapp">{t("start.rontgen.se")}</Link> : <Link href="/fotpasset" className="knapp">{t("start.rontgen.fotpass")}</Link>}
        </div>
      </div>
    </section>
  );
}
