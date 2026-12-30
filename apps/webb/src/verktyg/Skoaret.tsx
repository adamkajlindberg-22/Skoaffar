"use client";

import { skoar } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState, type KeyboardEvent } from "react";
import { Link } from "@/i18n/navigation";
import { Foto } from "@/komponenter/Foto";
import { Ruta } from "@/komponenter/Ruta";
import { bcp, kortnamn, skrivTal, visaPris } from "@/lib/form";
import { exempelar, fotoAv, somPar } from "@/lib/hylla";
import { idag, type Hyllsko } from "@/lib/kund";
import { sparaFil } from "@/lib/sparafil";
import { synligt } from "@/lib/synligt";
import css from "./Skoaret.module.css";
import { Vagg } from "./Vagg";

interface Blad { nyckel: string; /** null är kundens egen hylla. */ foto: string | null; stort: string; text: string; lank?: boolean }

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
    ...(veckodag ? [{ nyckel: "veckodag", foto: "/bilder/underlag-kullersten.webp", stort: versal(dagnamn(veckodag.dag)), text: t("veckodag", { namn: kortnamn(veckodag.sko.rad.namn) }) }] : []),
    ...(glomd ? [{ nyckel: "glomd", foto: foto(glomd.sko.rad), stort: t("dagar", { antal: glomd.dagar }), text: t("glomd", { namn: kortnamn(glomd.sko.rad.namn) }), lank: true }] : []),
  ];
  const b = blad[Math.min(nr, blad.length - 1)]!;
  const sista = nr >= blad.length - 1;
  const steg = (d: number) => ga((n) => Math.min(blad.length - 1, Math.max(0, n + d)));
  const pil = (e: KeyboardEvent) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); steg(d); } };
  const spara = async () => {
    try {
      const { ritaFotkort } = await import("@/lib/fotkort");
      const bild = await ritaFotkort({ foto: foto(mest.sko.rad), x: 0.5, y: 0.6, topp: t("rubrik"), stort: t("ganger", { antal: mest.ganger }), rader: varde?.sko === mest.sko ? [t("bildBada", { namn: kortnamn(mest.sko.rad.namn), pris: visaPris({ belopp: varde.perGang, valuta: "SEK" }, sprak) })] : [t("mest", { namn: kortnamn(mest.sko.rad.namn) }), ...(varde ? [t("bildPris", { pris: visaPris({ belopp: varde.perGang, valuta: "SEK" }, sprak), namn: kortnamn(varde.sko.rad.namn) })] : [])] });
      if (!bild) throw new Error();
      await sparaFil(bild, "kardua-skoar.jpg");
      sattFel(false);
    } catch { sattFel(true); }
  };
  return (
    <section className={css.band}>
      <div className={css.bandfoto}><Foto src={foto(mest.sko.rad)} alt="" fill sizes="(min-width: 900px) 70vw, 134vw" quality={86} unoptimized={foto(mest.sko.rad).startsWith("data:")} /></div>
      <div className={css.bandtext}>
        <h2 className="rubrik">{t("rubrik")}</h2>
        <p className="ingress">{t("ingress", { ganger: skrivTal(ar.ganger, sprak) })}</p>
        <button type="button" className="knapp knapp-ram" onClick={() => { ga(0); oppna(true); }}>{t("oppna")}</button>
        {exempel && <p className="liten tyst">{t("exempel")}</p>}
      </div>
      <Ruta oppen={oppen} stang={() => oppna(false)} rubrik={t("rubrik")} form="film">
        <div className={css.blad} onKeyDown={pil}>
          <div className={css.foto} onClick={(e) => steg(e.clientX < innerWidth * 0.3 ? -1 : 1)}>{b.foto ? <Foto key={b.foto} src={b.foto} alt="" fill sizes="(min-width: 900px) 60vw, 100vw" quality={86} unoptimized={b.foto.startsWith("data:")} /> : <div className={css.hyllan} inert><Vagg skor={hylla.slice(0, 9)} vald={null} valj={() => {}} /></div>}</div>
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
