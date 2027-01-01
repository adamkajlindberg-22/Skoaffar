"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FILMFORMAT } from "@/lib/filmformat";
import { klass } from "@/lib/form";
import { narLaddad } from "@/lib/laddad";
import css from "./Slinga.module.css";

interface Props {
  /** Filnamnet under /slinga, utan format. */
  namn: string;
  /** Finns filmen också i stående format? */
  mobil?: boolean;
  /** Stillbilden. Syns tills filmen rullar och när rörelse är avstängd. */
  bild: ReactNode;
  /** Filmen spelas bara när den är vald och syns. */
  aktiv?: boolean;
  /** Ljudet är av tills någon ber om det. */
  ljud?: boolean;
  /** Hämta filmen i förväg, så att den kan börja direkt när det blir dess tur. */
  forbered?: boolean;
  /** Spelar filmen en gång och ropar sedan, i stället för att gå runt. */
  onSlut?: () => void;
  /** Spelar filmen en gång och stannar på sista rutan. */
  engang?: boolean;
  onRullar?: () => void;
  className?: string;
}

/** Sant när 4K har hackat på den här enheten. Då gäller HD under resten av besöket. */
let hackar = false;

/**
 * Den skarpaste filmen som enheten kan spela utan att hacka. Helst ett format som har en egen krets, det drar minst batteri.
 * En stark dator klarar 4K även utan krets. Telefoner och svagare datorer får då HD.
 */
async function valjFil(bas: string, behov: number, staende: boolean): Promise<string> {
  const smal = staende ? 1080 : 1920;
  const hd = `${bas}-hd.mp4`;
  if (hackar || behov <= smal * 1.05 || !navigator.mediaCapabilities) return hd;
  const [width, height] = staende ? [2160, 3840] : [3840, 2160];
  const format = await Promise.all(FILMFORMAT.map(async ([kodek, slut]) => {
    /* Kan webbläsaren inte svara räknas formatet bort. */
    const svar = await navigator.mediaCapabilities.decodingInfo({ type: "file", video: { contentType: `video/mp4; codecs="${kodek}"`, width, height, bitrate: 15_000_000, framerate: 24 } }).catch(() => null);
    return { fil: `${bas}-4k-${slut}.mp4`, gar: !!svar?.supported && svar.smooth, krets: !!svar?.powerEfficient };
  }));
  const gar = format.filter((f) => f.gar);
  const stark = matchMedia("(pointer: fine)").matches && navigator.hardwareConcurrency >= 8;
  return (gar.find((f) => f.krets) ?? (stark ? gar[0] : undefined))?.fil ?? hd;
}

/** Filmad miljö som går runt. Hämtas först när den närmar sig och pausas när den inte syns. */
export function Slinga({ namn, mobil = false, bild, aktiv = true, ljud = false, forbered = false, engang = false, onSlut, onRullar, className }: Props) {
  const t = useTranslations("gemensamt");
  const ref = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const [kan, sattKan] = useState(false);
  const [syns, sattSyns] = useState(false);
  const [fil, sattFil] = useState<string | null>(null);
  const [pausad, pausa] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const spar = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || spar) return;
    const o = new IntersectionObserver(([e]) => sattSyns(!!e?.isIntersecting), { rootMargin: "25% 0px" });
    const avbryt = narLaddad(() => { sattKan(true); o.observe(el); });
    return () => { avbryt(); o.disconnect(); };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !kan || !syns || !(aktiv || forbered)) return;
    let giltig = true;
    const staende = matchMedia("(max-aspect-ratio: 1/1)");
    const valj = () => {
      const { width, height } = el.getBoundingClientRect();
      const hog = mobil && staende.matches;
      const kvot = hog ? 9 / 16 : 16 / 9;
      const behov = Math.max(width, height * kvot) * Math.min(devicePixelRatio || 1, 3);
      void valjFil(`/slinga/${namn}${hog ? "-mobil" : ""}`, behov, hog).then((f) => { if (giltig) sattFil(f); });
    };
    valj();
    staende.addEventListener("change", valj);
    return () => { giltig = false; staende.removeEventListener("change", valj); };
  }, [kan, syns, aktiv, forbered, namn, mobil]);

  useEffect(() => {
    const v = film.current;
    if (!v || !fil) return;
    if (!aktiv) {
      v.pause();
      /* Spola tillbaka när bilden har bytts, så att den gamla filmen inte hoppar. */
      const id = setTimeout(() => { v.currentTime = 0; }, 800);
      return () => clearTimeout(id);
    }
    if (engang && v.ended) return;
    if (syns && !pausad) void v.play().catch(() => { /* Webbläsaren sa nej. Stillbilden står kvar. */ });
    else v.pause();
  }, [fil, syns, aktiv, pausad, engang]);

  useEffect(() => {
    const v = film.current;
    if (v) v.muted = !(ljud && aktiv);
  }, [ljud, aktiv, fil]);

  const tillHd = () => {
    hackar = true;
    sattFil((f) => f && f.replace(/-4k-\w+/, "-hd"));
  };
  /* Efter tre sekunder vet vi om filmen flyter. Tappas fler än var sjunde ruta är HD vackrare. */
  const kollaFlyt = (v: HTMLVideoElement) => {
    if (!fil?.includes("-4k-")) return;
    const q = v.getVideoPlaybackQuality();
    if (q.totalVideoFrames < 72 || q.droppedVideoFrames * 7 < q.totalVideoFrames) return;
    tillHd();
  };

  /* Går filmen långsamt tappas inga rutor, men då hinner varken enheten eller nätet med 4K. Står den nästan still byts den efter fyra sekunder, och går den under trekvarts fart efter åtta. En film som inte ens har kommit igång får dubbelt så lång tid. */
  const fyrak = !!fil?.includes("-4k-");
  useEffect(() => {
    const v = film.current;
    if (!v || !fyrak || !syns || !aktiv || pausad) return;
    let fran = v.currentTime, stod = 0;
    const id = setInterval(() => {
      const gick = v.currentTime - fran;
      fran = v.currentTime;
      if (document.hidden || v.ended || gick < 0 || gick >= 3) { stod = 0; return; }
      stod += gick < 1.5 ? 2 : 1;
      if (stod >= (v.dataset.rullar === undefined ? 4 : 2)) tillHd();
    }, 4000);
    return () => clearInterval(id);
  }, [fyrak, fil, syns, aktiv, pausad]);

  return (
    <div ref={ref} className={klass(css.slinga, className)}>
      {bild}
      {kan && fil && (
        <video key={fil} ref={film} className={css.film} src={fil} muted loop={!onSlut && !engang} playsInline disablePictureInPicture preload="auto" aria-hidden="true" tabIndex={-1}
          onPlaying={(e) => { e.currentTarget.dataset.rullar = ""; onRullar?.(); }} onTimeUpdate={(e) => kollaFlyt(e.currentTarget)} onEnded={onSlut} />
      )}
      {kan && aktiv && !engang && (
        <button type="button" className={css.knapp} onClick={() => pausa((p) => !p)} aria-label={t(pausad ? "spelaFilm" : "pausaFilm")}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{pausad ? <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /> : <path d="M8.5 6v12M15.5 6v12" stroke="currentColor" strokeWidth="2.4" />}</svg>
        </button>
      )}
    </div>
  );
}
