"use client";

import { bedom, inreMatt, langstaFoten, luftFramforTan } from "@kardua/passform";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { Ogla } from "@/komponenter/Snore";
import { Uppifran } from "@/komponenter/Uppifran";
import { useFotpass } from "@/lib/kund";
import { exempelfot } from "@/lib/passa";
import css from "./Rontgenscen.module.css";

/** Scen 2. Foten i skon, i mm. Räknar på kundens egna mått när de finns. */
export function Rontgenscen({ skor }: { skor: Record<number, number> }) {
  const t = useTranslations();
  const pass = useFotpass();
  const { fot, sida } = langstaFoten(pass?.par ?? exempelfot);
  const alla = Object.entries(skor).map(([eu, langd]) => inreMatt(Number(eu), langd));
  const narmast = alla.reduce((a, b) => (Math.abs(b.inreLangd - fot.langd - 13) < Math.abs(a.inreLangd - fot.langd - 13) ? b : a));
  const mitt = Math.min(Math.max(alla.indexOf(narmast), 1), alla.length - 2);
  const tre = alla.slice(mitt - 1, mitt + 2);
  const [vald, valj] = useState<number | null>(null);
  const nu = tre.find((s) => s.eu === vald) ?? narmast;
  const minsta = tre[0]!;
  const ord = (s: typeof nu) => t(`passning.${bedom(fot, s, "sneaker")}`, { storlek: s.eu });
  const luft = luftFramforTan(fot, nu);
  const luftrad = luft < 0 ? t("passning.ingenLuft", { mm: -luft }) : t(sida === "hoger" ? "passning.luftHoger" : sida === "vanster" ? "passning.luftVanster" : "passning.luftLika", { mm: luft });

  return (
    <section className={css.scen} data-ljus="rontgen">
      <div className={`innehall ${css.rutnat}`}>
        <figure className={css.bild}>
          <Uppifran fot={fot.langd} sko={nu.inreLangd} storlek={nu.eu} />
          <figcaption className="liten tyst">
            {pass ? t("start.rontgen.ditt", { mm: fot.langd }) : t("passning.exempelfot")} {t("passning.ingenRontgen")}
          </figcaption>
        </figure>
        <div className={css.text}>
          <h2 className="rubrik">{ord(narmast)}. {narmast !== minsta && `${ord(minsta)}.`}</h2>
          <p className="ingress">{t("start.rontgen.text")}</p>
          <div className={css.val} role="radiogroup" aria-label={t("passning.storlek")}>
            {tre.map((s) => (
              <button key={s.eu} type="button" role="radio" aria-checked={s === nu} tabIndex={s === nu ? 0 : -1} onClick={() => valj(s.eu)}
                onKeyDown={(e) => {
                  const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                  if (!d) return;
                  e.preventDefault();
                  const n = tre[(tre.indexOf(s) + d + tre.length) % tre.length]!;
                  valj(n.eu);
                  (e.currentTarget.parentElement?.children[tre.indexOf(n)] as HTMLElement | undefined)?.focus();
                }}
              >
                {s.eu}
                <Ogla synlig={s === nu} />
              </button>
            ))}
          </div>
          <p className={css.dom} aria-live="polite">{ord(nu)}. {luftrad}</p>
          {pass ? <Link href="/skor" className="knapp">{t("start.rontgen.se")}</Link> : <Link href="/fotpasset" className="knapp">{t("start.rontgen.fotpass")}</Link>}
        </div>
      </div>
    </section>
  );
}
