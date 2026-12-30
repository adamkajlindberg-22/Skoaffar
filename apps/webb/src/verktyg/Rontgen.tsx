"use client";

import { ovanform } from "@kardua/design";
import { bedomBredd, bredasteFoten, langstaFoten } from "@kardua/passform";
import { lampan } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { kortnamn } from "@/lib/form";
import { useAdress } from "@/lib/adress";
import { Dagbild } from "@/komponenter/Skobild";
import { Lampa } from "@/komponenter/Lampa";
import { Snorhjalp } from "@/komponenter/Snorhjalp";
import { Storlekar } from "@/komponenter/Storlekar";
import { Uppifran } from "@/komponenter/Uppifran";
import type { Skorna } from "@/lib/katalog";
import { useFotpass, useKund, valjPerson } from "@/lib/kund";
import { doma, exempelfot, narmast, skonHarSnoren } from "@/lib/passa";
import { piltangent } from "@/lib/rorelse";
import { MITT } from "@/lib/vitbild";
import { skrivFraga } from "@/lib/skrivfraga";
import { Genomlyst } from "./Genomlyst";
import { medSkor } from "./medSkor";
import { Skoval } from "./Skoval";
import css from "./Verktyg.module.css";
import egen from "./Rontgen.module.css";

/** Skoröntgen. Foten i skon från sidan och uppifrån, med domen i millimeter. */
export const Rontgen = medSkor(Rontgningen, { ur: ["sko"], minst: 1 });

function Rontgningen({ children, ...skorna }: Skorna & { children: ReactNode }) {
  const { skor } = skorna;
  const start = useAdress().get("sko");
  const t = useTranslations("rontgen");
  const p = useTranslations("passning");
  const sprak = useLocale() as "sv" | "en";
  const pass = useFotpass();
  const { personer } = useKund();
  const [handle, sattHandle] = useState(start && skor.some((s) => s.handle === start) ? start : skor[0]!.handle);
  const [val, valj] = useState<number | null>(null);
  const [hel, sattHel] = useState(false);
  const [valtTre, sattTre] = useState(false);
  const sko = skor.find((s) => s.handle === handle)!;
  /* Kängorna är fotade snett framifrån. Där är 3D den enda vägen in. */
  const bara3d = !sko.bilder.rontgen && !!sko.modell;
  const tre = !!sko.modell && (valtTre || bara3d);
  const par = pass?.par ?? exempelfot;
  const eu = val && sko.storlekar.some((s) => s.eu === val) ? val : narmast(sko, par).eu;
  const storlek = sko.storlekar.find((s) => s.eu === eu)!;
  const dom = doma(sko, storlek, par);
  const fot = langstaFoten(par);
  const skriv = (n: number) => String(n).replace(".", sprak === "sv" ? "," : ".");
  const luft = dom.luft < 0 ? p("ingenLuft", { mm: -dom.luft }) : p(!pass ? "luftLika" : dom.sida === "hoger" ? "luftHoger" : dom.sida === "vanster" ? "luftVanster" : "luftLika", { mm: dom.luft });
  const bredd = storlek.matt ? bedomBredd(bredasteFoten(par), storlek.matt, sko.typ) : null;
  const byt = (h: string) => {
    sattHandle(h);
    valj(null);
    skrivFraga(`sko=${h}`);
  };
  const bild = (src: string, alt: string) => <Image src={src} alt={alt} fill sizes="(min-width: 900px) 50vw, 100vw" quality={86} preload />;

  return (
    <>
      <div className={egen.inledning}>
        <header>{children}</header>
        <Skoval {...skorna} vald={handle} valj={byt} etikett={t("valjSko")} />
      </div>
      {personer.length > 1 && (
        <div className={css.val} role="radiogroup" aria-label={t("vems")} onKeyDown={piltangent}>
          {personer.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x.id === pass?.id} tabIndex={x.id === pass?.id ? 0 : -1} onClick={() => valjPerson(x.id)}>{x.namn}</button>)}
        </div>
      )}
      <div className={css.tva}>
        <div className={egen.sida}>
          {tre && sko.modell ? (
            <>
              <Genomlyst sko={sko} fot={fot.fot.langd} inre={dom.storlek.inreLangd} hel={hel} />
              <p className="liten tyst">{t("tre_hjalp")}</p>
              <button type="button" className="knapp knapp-ram" aria-pressed={hel} onClick={() => sattHel((h) => !h)}>{t(hel ? "igenom" : "dagsljus3d")}</button>
            </>
          ) : sko.bilder.rontgen ? (
            <>
              <Lampa key={handle} className={egen.lampa} dag={bild(sko.bilder.dag, sko.alt[sprak])} rontgen={bild(sko.bilder.rontgen, "")} hel={hel} {...lampan(sko, true)} vagg={sko.typ !== "sneaker"} storlek={0.36} />
              <button type="button" className="knapp knapp-ram" aria-pressed={hel} onClick={() => sattHel((h) => !h)}>{t(hel ? "dagsljus" : "hela")}</button>
            </>
          ) : (
            <>
              <div className={egen.lampa} data-vagg={sko.typ !== "sneaker" || undefined}><Dagbild key={handle} bilder={sko.bilder} ruta={100 / 84} plats={MITT} alt={sko.alt[sprak]} sizes="(min-width: 900px) 50vw, 100vw" quality={86} preload /></div>
              <p className="liten tyst">{t("ingenSidobild")}</p>
            </>
          )}
          {/* Under bilden, så att skon står på samma plats vilken man än väljer. */}
          {sko.modell && !bara3d && (
            <div className={css.val} role="radiogroup" aria-label={t("visa")} onKeyDown={piltangent}>
              {([false, true] as const).map((x) => <button key={String(x)} type="button" role="radio" aria-checked={tre === x} tabIndex={tre === x ? 0 : -1} onClick={() => { sattTre(x); sattHel(false); }}>{t(x ? "tre" : "sida")}</button>)}
            </div>
          )}
        </div>
        <div className={css.hog}>
          <div className={egen.ovan}><Uppifran fot={fot.fot.langd} sko={dom.storlek.inreLangd} form={ovanform(sko.typ, sko.material.ovandel)} storlek={eu} sizes="(min-width: 900px) 45vw, 100vw" /></div>
          <div aria-live="polite" className={egen.dom}>
            <h2 className="mellan">{!pass && `${p("paExempel", { mm: fot.fot.langd })} `}{p(dom.passning, { storlek: skriv(eu) })}.</h2>
            <p className="ingress">{luft} {bredd && dom.passning !== "smal" && p(`bredd_${bredd}`)}</p>
            {pass && <Snorhjalp snoren={skonHarSnoren(sko)} passning={dom.passning} bredd={bredd} />}
            <p className="liten tyst">{p(storlek.matt?.kalla === "uppmatt" ? "uppmatt" : storlek.matt?.kalla === "tabell" ? "tabell" : storlek.matt ? "leverantor" : "raknad")}.</p>
          </div>
          <div>
            <p id="rstorlek" className="stark">{p("storlek")} <span className="liten tyst">{p(`last_${sko.last ?? "saknas"}`)}</span></p>
            <Storlekar sko={sko} eu={eu} valj={valj} etikett="rstorlek" />
          </div>
          <div className={css.rad}>
            {pass ? <Link href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle } }} className="knapp">{t("tillSkon", { namn: kortnamn(sko.namn) })}</Link> : <Link href="/fotpasset" className="knapp">{t("mat")}</Link>}
            <Link href={{ pathname: "/jamfor", query: { a: sko.handle } }} className="textknapp">{t("jamfor")}</Link>
          </div>
        </div>
      </div>
    </>
  );
}
