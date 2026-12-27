"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { klass } from "@/lib/form";
import css from "./Film.module.css";

export interface Filmkarta {
  antal: number;
  bred: { b: number; h: number };
  hog: { b: number; h: number };
  /** Var varje del sitter i sista bildrutan, i procent av bilden. */
  delar?: Record<string, { bred: [number, number]; hog: [number, number] }>;
}

interface Props {
  namn: "vaggen" | "isar";
  /** Hur lång filmen är, i skärmhöjder utöver den första. */
  langd: number;
  /** Stillbilden som visas innan filmen har hämtats och när rörelse är avstängd. */
  stilla: ReactNode;
  /** Ligger fast ovanpå filmen. */
  fast?: ReactNode;
  className?: string;
  children?: ReactNode;
  start?: number;
  slut?: number;
  /** Bilden hålls fast i nederkanten när skärmen har annat format än filmen. */
  nere?: boolean;
}

const FONSTER = 7;
const nr = (i: number) => String(i + 1).padStart(3, "0");

/**
 * Film som följer skrollen. Sidan skrollar som vanligt, filmen ligger bara kvar.
 * Bildrutorna hämtas när scenen närmar sig och avkodas i förväg några steg åt vardera hållet.
 */
export function Film({ namn, langd, stilla, fast, className, children, start = 0, slut = 1, nere = false }: Props) {
  const ref = useRef<HTMLElement>(null);
  const duk = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = ref.current;
    const c = duk.current;
    const ctx = c?.getContext("2d", { alpha: false });
    if (!el || !c || !ctx) return;
    const lugn = matchMedia("(prefers-reduced-motion: reduce)");
    const spar = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (lugn.matches || spar) {
      el.dataset.lugn = "";
      return;
    }

    let format: "bred" | "hog" = "bred";
    let karta: Filmkarta | null = null;
    let blobbar: (Blob | undefined)[] = [];
    let avkodade = new Map<number, ImageBitmap>();
    const pagar = new Set<number>();
    let avbryt = new AbortController();
    let mal = 0;
    let nu = -1;
    let ritad = -1;
    let id = 0;
    let nara = false;
    let borta = false;

    const mat = () => {
      const r = el.getBoundingClientRect();
      const vag = r.height - innerHeight;
      const p = vag > 0 ? Math.min(1, Math.max(0, -r.top / vag)) : 0;
      el.style.setProperty("--p", p.toFixed(4));
      mal = Math.min(1, Math.max(0, (p - start) / (slut - start)));
    };

    const avkoda = async (i: number) => {
      const blob = blobbar[i];
      if (!blob || avkodade.has(i) || pagar.has(i)) return;
      pagar.add(i);
      const karna = avkodade;
      try {
        const bild = await createImageBitmap(blob);
        if (borta || karna !== avkodade) bild.close();
        else { avkodade.set(i, bild); begar(); }
      } catch { /* En trasig bildruta hoppas över, grannen visas i stället. */ }
      pagar.delete(i);
    };

    const rita = (i: number) => {
      let bast = -1;
      for (const k of avkodade.keys()) if (bast < 0 || Math.abs(k - i) < Math.abs(bast - i)) bast = k;
      if (bast < 0 || bast === ritad) return;
      const bild = avkodade.get(bast)!;
      const s = Math.max(c.width / bild.width, c.height / bild.height);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bild, (c.width - bild.width * s) / 2, (c.height - bild.height * s) / (nere ? 1 : 2), bild.width * s, bild.height * s);
      ritad = bast;
      el.dataset.film = "";
    };

    const steg = () => {
      id = 0;
      if (!karta) return;
      const sista = karta.antal - 1;
      if (nu < 0) nu = mal * sista;
      const avstand = mal * sista - nu;
      nu += Math.abs(avstand) < 0.02 ? avstand : avstand * 0.18;
      const i = Math.round(nu);
      for (const [k, b] of avkodade) if (Math.abs(k - i) > FONSTER + 2) { b.close(); avkodade.delete(k); }
      for (let d = 0; d <= FONSTER; d++) { void avkoda(i + d); if (d) void avkoda(i - d); }
      rita(i);
      /* I ändlägena visas en skarpare stillbild. */
      el.dataset.vila = nu < 0.4 ? "start" : nu > sista - 0.4 ? "slut" : "";
      if (Math.abs(mal * sista - nu) > 0.02) begar();
    };
    const begar = () => { id ||= requestAnimationFrame(steg); };

    const hamta = async () => {
      const signal = avbryt.signal;
      const bas = `/film/${namn}`;
      try {
        const svar = await fetch(`${bas}/manifest.json`, { signal });
        if (!svar.ok) return;
        karta = (await svar.json()) as Filmkarta;
        el.dispatchEvent(new CustomEvent("kardua:film", { detail: { karta, format } }));
        blobbar = new Array(karta.antal);
        /* Var åttonde ruta först, så att filmen går att skrolla direkt. Sedan fylls resten på. */
        const ordning = [8, 4, 2, 1].flatMap((n, v, alla) => Array.from({ length: karta!.antal }, (_, i) => i).filter((i) => i % n === 0 && (v === 0 || i % alla[v - 1]! !== 0)));
        let k = 0;
        const arbeta = async () => {
          while (k < ordning.length) {
            const i = ordning[k++]!;
            const r = await fetch(`${bas}/${format}/${nr(i)}.webp`, { signal });
            if (!r.ok) continue;
            blobbar[i] = await r.blob();
            if (Math.abs(i - nu) <= FONSTER || avkodade.size === 0) void avkoda(i);
            begar();
          }
        };
        await Promise.all(Array.from({ length: 6 }, arbeta));
      } catch { /* Avbruten eller utan nät: stillbilden står kvar. */ }
    };

    const storlek = () => {
      const r = c.getBoundingClientRect();
      const tathet = Math.min(devicePixelRatio || 1, 2);
      const b = Math.round(r.width * tathet);
      const h = Math.round(r.height * tathet);
      if (c.width !== b || c.height !== h) { c.width = b; c.height = h; ritad = -1; }
      const nytt = r.width / r.height <= 1 ? "hog" : "bred";
      if (nytt !== format && nara) {
        format = nytt;
        avbryt.abort();
        avbryt = new AbortController();
        avkodade.forEach((x) => x.close());
        avkodade = new Map();
        pagar.clear();
        void hamta();
      } else format = nytt;
      mat();
      begar();
    };

    const skroll = () => { mat(); begar(); };
    const ro = new ResizeObserver(storlek);
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      nara = true;
      io.disconnect();
      storlek();
      const kor = () => { if (!borta) void hamta(); };
      if ("requestIdleCallback" in window) requestIdleCallback(kor, { timeout: 1500 });
      else setTimeout(kor, 300);
    }, { rootMargin: "120% 0px" });
    io.observe(el);
    addEventListener("scroll", skroll, { passive: true });
    mat();

    return () => {
      borta = true;
      removeEventListener("scroll", skroll);
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(id);
      avbryt.abort();
      avkodade.forEach((x) => x.close());
    };
  }, [namn, start, slut, nere]);

  return (
    <section ref={ref} className={klass(css.film, className)} style={{ "--langd": langd } as CSSProperties}>
      <div className={css.fast}>
        <div className={css.stilla}>{stilla}</div>
        <canvas ref={duk} className={css.duk} aria-hidden="true" />
        {fast}
      </div>
      {children && <div className={css.over}>{children}</div>}
    </section>
  );
}
