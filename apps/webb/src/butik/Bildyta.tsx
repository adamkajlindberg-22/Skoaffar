"use client";

import { lampan, type Foto as Skofoto, type Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { Foto } from "@/komponenter/Foto";
import { Vitfoto } from "@/komponenter/Skobild";
import { MITT } from "@/lib/vitbild";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { bildmatt, forladda } from "./forladda";
import { Lampa } from "@/komponenter/Lampa";
import { Tradning } from "@/komponenter/Snore";
import { fotfil } from "@/lib/fotfil";
import type { Skovy } from "@/lib/tre";
import css from "./Bildyta.module.css";

type Lage = "lampa" | "rontgen" | "lupp" | "snurra";

/* I fotot av kalkhörnet möts golv och vägg så här långt ner. */
const HORNLINJE = 0.63;
/** Flyttar fotot så att golvet i det ligger på samma höjd som golvet i 3D, och alltid fyller ytan. */
function stallHorn(el: HTMLElement, duk: HTMLElement, linje: number) {
  const { clientWidth: b, clientHeight: h } = duk;
  const sida = Math.max(b, h);
  const l = Math.min(0.8, Math.max(0.2, linje)) * h;
  const skala = Math.max(1, l / (HORNLINJE * sida), (h - l) / ((1 - HORNLINJE) * sida));
  el.style.transform = `translate(-50%, ${l - HORNLINJE * skala * sida}px) scale(${skala})`;
}

let senaste = "";

/** Produktens bild: lampan, hela röntgen, en lupp eller skon i 3D. 3D hämtas först när man ber om den. */
export function Bildyta({ sko, familj, foton }: { /** Leverantörens övriga foton, som man bläddrar bland. */ foton: Skofoto[]; sko: Pick<Sko, "handle" | "namn" | "alt" | "bilder" | "modell" | "typ">; /** Samma namn för alla färger av modellen. */ familj: string }) {
  const t = useTranslations("produkt");
  const sprak = useLocale() as "sv" | "en";
  const [lage, satt] = useState<Lage>("lampa");
  /* Lampan visar sig en gång per modell, inte igen för varje färg. */
  const [visaLampan] = useState(() => senaste !== familj);
  useEffect(() => { senaste = familj; }, [familj]);
  const [nr, sattNr] = useState(0);
  const [genom, sattGenom] = useState(false);
  const [isar, sattIsar] = useState(0);
  const [status, sattStatus] = useState<"vantar" | "klar" | "fel">("vantar");
  const duk = useRef<HTMLCanvasElement>(null);
  const vy = useRef<Skovy | null>(null);
  const horn = useRef<HTMLDivElement>(null);
  const tre = lage === "snurra";

  useEffect(() => {
    if (!tre || !sko.modell || !duk.current) return;
    let borta = false;
    const c = duk.current;
    sattStatus("vantar");
    import("@/lib/tre")
      .then(({ skapaSkovy }) => skapaSkovy(c, sko.modell!, "dag", { fotfil: fotfil(sko.typ), golvlinje: (y) => horn.current && stallHorn(horn.current, c, y) }))
      .then((v) => { if (borta) v.stang(); else { vy.current = v; sattStatus("klar"); } })
      .catch(() => { if (!borta) sattStatus("fel"); });
    return () => { borta = true; vy.current?.stang(); vy.current = null; };
  }, [tre, sko.modell, sko.typ]);
  useEffect(() => vy.current?.lage(genom ? "rontgen" : "dag"), [genom, status]);
  useEffect(() => vy.current?.isar(isar / 100), [isar, status]);

  /* Hämtningen börjar redan när fingret eller musen når knappen. */
  const forbered = () => { if (!sko.modell) return; void import("@/lib/tre").catch(() => {}); void fetch(sko.modell, { priority: "low" }).catch(() => {}); };
  const mork = lage === "rontgen" || (tre && genom);
  const alla: Pick<Skofoto, "src" | "vitt" | "bredd" | "hojd">[] = [{ src: sko.bilder.dag, ...(sko.bilder.dag === sko.bilder.kort && sko.bilder.vitt ? { vitt: sko.bilder.vitt } : {}) }, ...foton];
  const visat = alla[nr] ?? alla[0]!;
  /* Ett brett foto visas helt. Beskuret till rutan hade skon hamnat utanför. */
  const brett = nr > 0 && !visat.vitt && (visat.bredd ?? 1) / (visat.hojd ?? 1) > 1.25;
  const bild = (src: string, alt: string, forst = false, sizes: string = bildmatt.yta) => <Vitfoto src={src} vitt={src === visat.src ? visat.vitt : undefined} ruta={1} plats={MITT} alt={alt} sizes={sizes} quality={86} {...(forst ? { preload: nr === 0, ...(nr > 0 && { loading: "eager" as const }) } : {})} style={brett ? { objectFit: "contain" } : undefined} />;
  const bladdra = (steg: number) => sattNr((n) => (n + steg + alla.length) % alla.length);
  const rorde = useRef<{ x: number; y: number } | null>(null);
  const svepbar = alla.length > 1 && lage === "lampa" && !(nr === 0 && sko.bilder.rontgen);
  const luppfoto = nr ? visat.src : sko.bilder.kort;
  const granser: { x: [number, number]; y: [number, number] } = { x: [12, 88], y: [16, 84] };

  return (
    <div className={css.yta} data-mork={mork || undefined} data-vagg={sko.typ !== "sneaker" || undefined} data-hel={visat.vitt || brett ? "" : undefined} data-tre={tre || undefined}>
      <div
        className={css.scen}
        onTouchStart={(e) => { const p = e.touches[0]; rorde.current = svepbar && p && e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null; }}
        onTouchEnd={(e) => { const a = rorde.current, p = e.changedTouches[0]; rorde.current = null; if (!a || !p) return; const dx = p.clientX - a.x; if (Math.abs(dx) > 44 && Math.abs(dx) > 1.5 * Math.abs(p.clientY - a.y)) bladdra(dx < 0 ? 1 : -1); }}
      >
        {/* Bilden följer med hit från listan. */}
        <ViewTransition name={`sko-${sko.handle}`} share="sko" default="none">
          <div className={css.bild} hidden={tre} data-form={sko.modell ? undefined : (sko.bilder.form ?? undefined)}>
            {/* Alla färger är fotade på samma plats. Byter man färg tonar den nya fram i samma sko. */}
            <ViewTransition name={`farg-${familj}`} share="farg" default="none"><div className={css.bild}><Lampa
              className={css.lampa}
              key={nr}
              dag={bild(visat.src, nr ? t("fotoNr", { nr: nr + 1, antal: alla.length }) : sko.alt[sprak], true)}
              rontgen={nr === 0 && sko.bilder.rontgen ? bild(sko.bilder.rontgen, t("altRontgen", { namn: sko.namn })) : null}
              hel={lage === "rontgen"}
              visa={visaLampan}
              {...lampan(sko)}
              storlek={0.36}
            /></div></ViewTransition>
            {/* Luppen ligger ovanpå, så att skon syns medan det större fotot hämtas. */}
            {lage === "lupp" && <Lampa className={css.lampa} dag={bild(luppfoto, "")} rontgen={bild(luppfoto, "", true, bildmatt.lupp)} hel={false} vila={sko.typ === "ballerina" ? { x: 42, y: 55 } : { x: 63, y: 50 }} granser={granser} storlek={0.4} lupp={{ ganger: 2.4, etikett: t("altLupp", { namn: sko.namn }) }} />}
          </div>
        </ViewTransition>
        {tre && (
          <div className={css.tre}>
            <div className={css.horn} ref={horn}><Foto src="/bilder/horn.webp" alt="" fill sizes="(min-width: 900px) 100vh, 100vw" quality={86} /></div>
            <canvas ref={duk} role="img" aria-label={t("alt3d", { namn: sko.namn })} tabIndex={0} onKeyDown={(e) => { const d = e.key === "ArrowLeft" ? -0.4 : e.key === "ArrowRight" ? 0.4 : 0; if (d) { e.preventDefault(); vy.current?.snurra(d); } }} />
            {status === "vantar" && <div className={css.vanta}><Tradning text={t("hamtar3d")} /></div>}
            {status === "fel" && <p className={css.vanta} role="alert">{t("fel3d")}</p>}
          </div>
        )}
      </div>
      <div className={css.reglage}>
        {alla.length > 1 && !tre && lage !== "rontgen" && (
          <div role="group" aria-label={t("foton")} className={css.foton}>
            {alla.map((f, i) => <button key={f.src} type="button" aria-pressed={i === nr} aria-label={t("fotoNr", { nr: i + 1, antal: alla.length })} onClick={() => sattNr(i)}><Vitfoto src={f.src} vitt={f.vitt} ruta={1} plats={MITT} alt="" sizes="64px" quality={86} /></button>)}
          </div>
        )}
        <div role="group" aria-label={t("vy")} className={css.knappar}>
          <button type="button" className="knapp knapp-ram" aria-pressed={lage === "lampa"} onClick={() => satt("lampa")}>{t(sko.bilder.rontgen ? "dagsljus" : "foto")}</button>
          {sko.bilder.rontgen && <button type="button" className="knapp knapp-ram" aria-pressed={lage === "rontgen"} onClick={() => { sattNr(0); satt("rontgen"); }}>{t("rontgen")}</button>}
          <button type="button" className="knapp knapp-ram" aria-pressed={lage === "lupp"} onPointerEnter={() => !visat.vitt && forladda(luppfoto, "lupp")} onFocus={() => !visat.vitt && forladda(luppfoto, "lupp")} onClick={() => satt("lupp")}>{t("lupp")}</button>
          {sko.modell && <button type="button" className="knapp knapp-ram" aria-pressed={tre} onPointerEnter={forbered} onFocus={forbered} onClick={() => satt("snurra")}>{t("snurra")}</button>}
        </div>
        {tre && status === "klar" ? (
          <div className={css.treval}>
            <label className={css.isar}><span>{t("isar")}</span><input type="range" min={0} max={100} value={isar} onChange={(e) => sattIsar(+e.target.value)} /></label>
            <button type="button" className="textknapp" aria-pressed={genom} onClick={() => sattGenom((v) => !v)}>{genom ? t("dagsljus") : t("genomlys")}</button>
          </div>
        ) : lage === "lupp" ? <p className={`stark ${css.luppen}`}>{t("draLuppen")}</p> : lage === "lampa" && nr === 0 && sko.bilder.rontgen && <p className="stark">{t("draLampan")}</p>}
      </div>
    </div>
  );
}
