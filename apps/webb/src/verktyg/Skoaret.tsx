"use client";

import { skoar } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState, type KeyboardEvent } from "react";
import { Link } from "@/i18n/navigation";
import { Ruta } from "@/komponenter/Ruta";
import { bcp, kortnamn, skrivTal, visaPris } from "@/lib/form";
import { exempelar, fotoAv, HYLLFOTO, somPar, type Helfoto as Bilden } from "@/lib/hylla";
import { idag, type Hyllsko } from "@/lib/kund";
import { sparaFil } from "@/lib/sparafil";
import { synligt } from "@/lib/synligt";
import { Helfoto } from "./Helfoto";
import css from "./Skoaret.module.css";
import { Vagg } from "./Vagg";

interface Blad { nyckel: string; /** null är kundens egen hylla. */ foto: Bilden | null; stort: string; text: string; lank?: boolean }

/** Ditt skoår. Hyllans dagar som fem foton med varsin siffra. Räknas ut i webbläsaren och delas bara om man sparar bilden. */
export function Skoaret({ hylla, skor, exempel }: { hylla: Hyllsko[]; skor: Sko[]; exempel: boolean }) {
  const t = useTranslations("hyllan.aret");
  const sprak = useLocale();
  const [oppen, oppna] = useState(false);
  const [nr, ga] = useState(0);
  const [fel, sattFel] = useState(false);
  const nu = idag();
  const ar = useMemo(() => skoar((exempel ? exempelar(hylla, nu) : hylla).map((s) => ({ ...somPar(s), rad: s })), nu), [hylla, exempel, nu]);
  if (!ar.mest) return null;
  const foto = (s: Hyllsko, andra = false) => fotoAv(s, skor.find((x) => x.handle === s.handle), andra);
  const dagnamn = (d: number) => new Date(Date.UTC(2026, 0, 4 + d, 12)).toLocaleDateString(bcp(sprak), { weekday: "long" });
  const versal = (s: string) => s[0]!.toUpperCase() + s.slice(1);
  const { mest, varde, veckodag, glomd } = ar;
  const blad: Blad[] = [
    ar.dagar > 0
      ? { nyckel: "dagar", foto: null, stort: t("dagar", { antal: ar.dagar }), text: t("dagarText") }
      : { nyckel: "dagar", foto: null, stort: t("ganger", { antal: ar.ganger }), text: t("gangerText") },
    { nyckel: "mest", foto: foto(mest.sko.rad), stort: t("ganger", { antal: mest.ganger }), text: t("mest", { namn: kortnamn(mest.sko.rad.namn) }) },
    ...(varde ? [{ nyckel: "varde", foto: foto(varde.sko.rad, varde.sko === mest.sko), stort: visaPris({ belopp: varde.perGang, valuta: "SEK" }, sprak), text: t("varde", { namn: kortnamn(varde.sko.rad.namn) }) }] : []),
    ...(veckodag ? [{ nyckel: "veckodag", foto: { src: "/bilder/underlag-kullersten.webp" }, stort: versal(dagnamn(veckodag.dag)), text: t("veckodag", { namn: kortnamn(veckodag.sko.rad.namn) }) }] : []),
    ...(glomd ? [{ nyckel: "glomd", foto: foto(glomd.sko.rad), stort: t("dagar", { antal: glomd.dagar }), text: t("glomd", { namn: kortnamn(glomd.sko.rad.namn) }), lank: true }] : []),
  ];
  const b = blad[Math.min(nr, blad.length - 1)]!;
  const sista = nr >= blad.length - 1;
  const steg = (d: number) => ga((n) => Math.min(blad.length - 1, Math.max(0, n + d)));
  const pil = (e: KeyboardEvent) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); steg(d); } };
  const spara = async () => {
    try {
      const { ritaFotkort } = await import("@/lib/fotkort");
      const { src, vitt, motiv, fri } = foto(mest.sko.rad);
      const mitt = vitt ?? motiv;
      const rita = (bild: string, x: number, y: number) => ritaFotkort({ foto: bild, x, y, topp: t("rubrik"), stort: t("ganger", { antal: mest.ganger }), rader: varde?.sko === mest.sko ? [t("bildBada", { namn: kortnamn(mest.sko.rad.namn), pris: visaPris({ belopp: varde.perGang, valuta: "SEK" }, sprak) })] : [t("mest", { namn: kortnamn(mest.sko.rad.namn) }), ...(varde ? [t("bildPris", { pris: visaPris({ belopp: varde.perGang, valuta: "SEK" }, sprak), namn: kortnamn(varde.sko.rad.namn) })] : [])] });
      /* En friställd sko har ingen bakgrund att fylla kortet med, och leverantörens foto kan vara borta. Då blir det hyllan. */
      const bild = await (fri ? rita(HYLLFOTO, 0.5, 0.6) : rita(src, mitt ? mitt.x + mitt.b / 2 : 0.5, mitt ? mitt.y + mitt.h / 2 : 0.6).catch(() => rita(HYLLFOTO, 0.5, 0.6)));
      if (!bild) throw new Error();
      await sparaFil(bild, "kardua-skoar.jpg");
      sattFel(false);
    } catch { sattFel(true); }
  };
  return (
    <section className={css.band}>
      <div className={css.bandfoto}><Helfoto foto={foto(mest.sko.rad)} ruta={4 / 3} sizes="(min-width: 900px) 70vw, 134vw" /></div>
      <div className={css.bandtext}>
        <h2 className="rubrik">{t("rubrik")}</h2>
        <p className="ingress">{t("ingress", { ganger: skrivTal(ar.ganger, sprak) })}</p>
        <button type="button" className="knapp knapp-ram" onClick={() => { ga(0); oppna(true); }}>{t("oppna")}</button>
        {exempel && <p className="liten tyst">{t("exempel")}</p>}
      </div>
      <Ruta oppen={oppen} stang={() => oppna(false)} rubrik={t("rubrik")} form="film">
        <div className={css.blad} onKeyDown={pil}>
          <div className={css.foto} onClick={(e) => steg(e.clientX < innerWidth * 0.3 ? -1 : 1)}>{b.foto ? <Helfoto key={b.foto.src} foto={b.foto} ruta={1} sizes="(min-width: 900px) 60vw, 100vw" /> : <div className={css.hyllan} inert><Vagg skor={hylla.slice(0, 9)} vald={null} valj={() => {}} /></div>}</div>
          <div className={css.text}>
            <div key={b.nyckel} className={css.siffra} aria-live="polite">
              <p className="tyst">{t("nr", { nr: Math.min(nr, blad.length - 1) + 1, antal: blad.length })}</p>
              <p className={css.stort}>{b.stort}</p>
              <p className="ingress">{b.text}</p>
              {b.lank && <p><Link href="/dagens-skor" className="textknapp">{t("tillDagens")}</Link></p>}
            </div>
            <div className={css.steg} aria-hidden="true">{blad.map((x, i) => <span key={x.nyckel} data-pa={i <= nr || undefined} />)}</div>
            <div className={css.knappar}>
              <button type="button" className="knapp knapp-ram" disabled={nr === 0} onClick={() => steg(-1)}>{t("bakat")}</button>
              {sista ? <button type="button" className="knapp" onClick={() => void spara()}>{t("spara")}</button> : <button type="button" className="knapp" data-fokus="" onClick={() => steg(1)}>{t("framat")}</button>}
            </div>
            {fel && <p ref={synligt} className="fel" role="alert">{t("fel")}</p>}
          </div>
        </div>
      </Ruta>
    </section>
  );
}
