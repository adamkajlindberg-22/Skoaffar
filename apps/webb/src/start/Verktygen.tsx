"use client";

import type { Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Foto } from "@/komponenter/Foto";
import { Link } from "@/i18n/navigation";
import { utseende } from "@/lib/verktygsbild";
import { antalVerktyg, verktygsgrupper, verktygsvag, type Verktygsgrupp, type Verktygsnamn } from "@/lib/verktygen";
import css from "./Verktygen.module.css";

/** Matcha och Jämför har flera små bilder på sin egen sida. Här behövs en stor. */
const egnaFoton: Partial<Record<Verktygsnamn, [src: string, fokus: string]>> = {
  matcha: ["/bilder/kontor.webp", "76% 80%"],
  jamfor: ["/bilder/disk.webp", "66% 88%"],
  fraga: ["/bilder/kvarter-par.webp", "64% 72%"],
  valj: ["/bilder/dans.webp", "72% 80%"],
};
const fotot = (n: Verktygsnamn) => egnaFoton[n] ?? utseende[n].bilder[0]!;

/** Alla verktyg, i den ordning man behöver dem. Dator: namnen till höger och ett stort foto som byts när man pekar. Telefon: foton att dra i sidled. */
export function Verktygen({ sko }: { /** Skon som ställs på golvet. */ sko: Pick<Sko, "kategori" | "handle"> | undefined }) {
  const t = useTranslations();
  const [nu, sattNu] = useState<Verktygsnamn>("valj");
  /* Fotona hämtas först när någon pekar på dem. Det gamla ligger kvar tills det nya är framme. */
  const [hamtade, hamta] = useState<Verktygsnamn[]>(["valj"]);
  const [laddade, ladda] = useState<Verktygsnamn[]>(["valj"]);
  const visa = (n: Verktygsnamn) => { sattNu(n); hamta((h) => (h.includes(n) ? h : [...h, n])); };
  const [syns, sattSyns] = useState<Verktygsnamn>("valj");
  if (syns !== nu && laddade.includes(nu)) sattSyns(nu);
  return (
    <section className={css.scen} aria-labelledby="verktygen">
      <div className={`innehall ${css.topp}`}>
        <h2 id="verktygen" className="rubrik">{t("start.verktyg.rubrik", { antal: antalVerktyg(!!sko) })}</h2>
        <div className={css.sida}>
          <p className="ingress">{t("start.verktyg.text")}</p>
          <Link href="/verktyg" className="knapp knapp-ram">{t("start.verktyg.alla")}</Link>
        </div>
      </div>
      <div className={css.bord}>
        <div className={css.stor} aria-hidden="true">
          {hamtade.map((n) => <div key={n} data-syns={n === syns || undefined}><Foto src={fotot(n)[0]} alt="" fill sizes="(min-width: 900px) 104vw, 1px" quality={86} style={{ objectPosition: fotot(n)[1] }} onLoad={() => ladda((l) => (l.includes(n) ? l : [...l, n]))} /></div>)}
          <p className="ingress">{t(`verktyg.${nu}.text`)}</p>
        </div>
        <div className={css.grupper}>
          {(Object.keys(verktygsgrupper) as Verktygsgrupp[]).map((g) => (
            <section key={g} aria-labelledby={`start-${g}`}>
              <h3 id={`start-${g}`}>{t(`verktyg.grupp.${g}`)}</h3>
              <ul>
                {verktygsgrupper[g].map((n) => {
                  const vag = verktygsvag(n, sko);
                  return vag && (
                    <li key={n}>
                      <Link href={vag} data-nu={n === nu || undefined} onPointerEnter={(e) => { if (e.pointerType === "mouse") visa(n); }} onFocus={() => visa(n)}>
                        <span className={css.kort}><Foto src={fotot(n)[0]} alt="" fill sizes="(min-width: 640px) 66vw, 100vw" quality={86} style={{ objectPosition: fotot(n)[1] }} /></span>
                        <span className={css.namn}>{t(`verktyg.${n}.namn`)}</span>
                        <span className={css.vad}>{t(`verktyg.${n}.text`)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
