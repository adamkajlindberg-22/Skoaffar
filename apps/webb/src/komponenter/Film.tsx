"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { klass } from "@/lib/form";
import { narLaddad } from "@/lib/laddad";
import css from "./Film.module.css";
import { skapaFilmduk } from "./filmgl";

type Format = "bred" | "hog";
export interface Filmkarta {
  antal: number;
  bred: { b: number; h: number };
  hog: { b: number; h: number };
  /** Rutorna tonas in i varandra. Används när inget rör sig i bild, bara ljuset. */
  tona?: boolean;
  /** Var varje del sitter i sista bildrutan, i procent av bilden. */
  delar?: Record<string, { bred: [number, number]; hog: [number, number] }>;
}

interface Props {
  namn: "vaggen" | "isar";
  /** Hur lång filmen är, i skärmhöjder utöver den första. */
  langd: number;
  /** Stillbilderna. Den första ligger i ett element med data-start, den sista i ett med data-slut. */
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

const nr = (i: number) => String(i + 1).padStart(3, "0");
/** På en platta på höjden sänks bilden så här stor del av det som beskärs. */
const SANK = 0.4;
/** Fler punkter än en 4K-skärm har ritas aldrig. */
const MEST = 3840 * 2160;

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
    if (!el || !c) return;
    const spar = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || spar || !("WebGL2RenderingContext" in window)) {
      el.dataset.lugn = "";
      return;
    }

    let gl: ReturnType<typeof skapaFilmduk> = null;
    let format: Format = "bred";
    let karta: Filmkarta | null = null;
    let blobbar: (Blob | undefined)[] = [];
    let avkodade = new Map<number, ImageBitmap>();
    let lagda = { f0: -1, f1: -1, fa: false, fz: false };
    const pagar = new Set<number>();
    let avbryt = new AbortController();
    let mal = 0;
    let nu = -1;
    let id = 0;
    let smutsig = true;
    let nara = false;
    let borta = false;
    const bilder = { da: el.querySelector<HTMLImageElement>("[data-start] img"), dz: el.querySelector<HTMLImageElement>("[data-slut] img") };

    const mat = () => {
      const r = el.getBoundingClientRect();
      const vag = r.height - innerHeight;
      const p = vag > 0 ? Math.min(1, Math.max(0, -r.top / vag)) : 0;
      el.style.setProperty("--p", p.toFixed(4));
      mal = Math.min(1, Math.max(0, (p - start) / (slut - start)));
      el.toggleAttribute("data-sen", mal > 0.5);
    };

    /** Stillbilden i den storlek som webbläsaren redan har valt för skärmen. Inget hämtas två gånger. */
    const laggDetalj = async (plats: "da" | "dz") => {
      const img = bilder[plats];
      if (!img || !gl) return;
      img.loading = "eager";
      try {
        await img.decode();
        const vald = img.currentSrc;
        const bild = await createImageBitmap(img);
        if (!borta && gl && vald === img.currentSrc) { gl.detalj(plats, bild); smutsig = true; begar(); }
        bild.close();
      } catch { /* Utan stillbild visas bildrutan som den är. */ }
    };
    const platta = matchMedia("(max-aspect-ratio: 1/1) and (min-width: 40.0625em)");
    let hojd = 0.5;
    const nyDetalj = { da: () => void laggDetalj("da"), dz: () => void laggDetalj("dz") };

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

    const rita = (lage: number) => {
      if (!gl || !karta) return;
      const sista = karta.antal - 1;
      for (const [plats, i] of [["fa", 0], ["fz", sista]] as const) {
        const b = !lagda[plats] && avkodade.get(i);
        if (b) { gl.ruta(plats, b); lagda[plats] = true; smutsig = true; }
      }
      let i = karta.tona ? Math.min(sista, Math.floor(lage)) : Math.round(lage);
      let mellan = karta.tona ? lage - i : 0;
      if (!avkodade.has(i) || (mellan > 0 && !avkodade.has(Math.min(sista, i + 1)))) {
        let bast = -1;
        for (const k of avkodade.keys()) if (bast < 0 || Math.abs(k - lage) < Math.abs(bast - lage)) bast = k;
        if (bast < 0) return;
        i = bast;
        mellan = 0;
      }
      const tva = mellan > 0 ? Math.min(sista, i + 1) : i;
      if (lagda.f0 !== i) { gl.ruta("f0", avkodade.get(i)!); lagda.f0 = i; smutsig = true; }
      if (lagda.f1 !== tva) { gl.ruta("f1", avkodade.get(tva)!); lagda.f1 = tva; smutsig = true; }
      if (!smutsig && !karta.tona) return;
      const { b, h } = karta[format];
      const s = Math.max(c.width / b, c.height / h);
      const ub = c.width / (b * s);
      const uh = c.height / (h * s);
      gl.rita(mellan, [ub, uh, (1 - ub) / 2, (1 - uh) * hojd]);
      smutsig = false;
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
      const fonster = karta[format].b > 1000 ? 4 : 8;
      /* Första och sista rutan behövs som jämförelse och får ligga kvar tills de är uppladdade. */
      const behovs = (k: number) => Math.abs(k - i) <= fonster + 2 || (k === 0 && !lagda.fa) || (k === sista && !lagda.fz);
      for (const [k, b] of avkodade) if (!behovs(k)) { b.close(); avkodade.delete(k); }
      if (!lagda.fa) void avkoda(0);
      if (!lagda.fz) void avkoda(sista);
      for (let d = 0; d <= fonster; d++) { void avkoda(i + d); if (d) void avkoda(i - d); }
      rita(nu);
      el.dataset.vila = nu < 0.02 ? "start" : nu > sista - 0.02 ? "slut" : "";
      if (Math.abs(mal * sista - nu) > 0.001) begar();
    };
    const begar = () => { id ||= requestAnimationFrame(steg); };

    const hamta = async () => {
      const signal = avbryt.signal;
      const bas = `/film/${namn}`;
      try {
        const svar = await fetch(`${bas}/manifest.json`, { signal });
        if (!svar.ok) return;
        karta = (await svar.json()) as Filmkarta;
        const antal = karta.antal;
        el.dispatchEvent(new CustomEvent("kardua:film", { detail: { karta, format } }));
        blobbar = new Array(antal);
        void laggDetalj("da");
        void laggDetalj("dz");
        /* Var åttonde ruta och den sista först, så att filmen går att skrolla direkt. Sedan fylls resten på. */
        const grad = (i: number) => (i === antal - 1 || i % 8 === 0 ? 0 : i % 4 === 0 ? 1 : i % 2 === 0 ? 2 : 3);
        const ordning = Array.from({ length: antal }, (_, i) => i).sort((a, b) => grad(a) - grad(b) || a - b);
        let k = 0;
        const arbeta = async () => {
          while (k < ordning.length) {
            const i = ordning[k++]!;
            const r = await fetch(`${bas}/${format}/${nr(i)}.webp`, { signal });
            if (!r.ok) continue;
            blobbar[i] = await r.blob();
            begar();
          }
        };
        await Promise.all(Array.from({ length: 6 }, arbeta));
      } catch { /* Avbruten eller utan nät: stillbilden står kvar. */ }
    };

    const nollstall = () => {
      avbryt.abort();
      avbryt = new AbortController();
      avkodade.forEach((x) => x.close());
      avkodade = new Map();
      lagda = { f0: -1, f1: -1, fa: false, fz: false };
      pagar.clear();
      gl?.detalj("da", null);
      gl?.detalj("dz", null);
      delete el.dataset.film;
    };

    const storlek = () => {
      const r = c.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const tathet = Math.min(devicePixelRatio || 1, Math.sqrt(MEST / (r.width * r.height)));
      const b = Math.round(r.width * tathet);
      const h = Math.round(r.height * tathet);
      if (c.width !== b || c.height !== h) { c.width = b; c.height = h; smutsig = true; }
      const nytt: Format = r.width / r.height <= 1 ? "hog" : "bred";
      if (nytt !== format) {
        format = nytt;
        if (nara) { nollstall(); void hamta(); }
      }
      hojd = nere ? (platta.matches ? 1 - SANK : 1) : 0.5;
      mat();
      begar();
    };

    const skroll = () => { mat(); begar(); };
    const tappad = (e: Event) => { e.preventDefault(); borta = true; delete el.dataset.film; };
    c.addEventListener("webglcontextlost", tappad);
    const ro = new ResizeObserver(storlek);
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      const kor = () => {
        if (borta) return;
        gl = skapaFilmduk(c);
        if (!gl) { el.dataset.lugn = ""; return; }
        nara = true;
        bilder.da?.addEventListener("load", nyDetalj.da);
        bilder.dz?.addEventListener("load", nyDetalj.dz);
        storlek();
        void hamta();
      };
      if ("requestIdleCallback" in window) requestIdleCallback(kor, { timeout: 1500 });
      else setTimeout(kor, 300);
    }, { rootMargin: "120% 0px" });
    const avbrytVantan = narLaddad(() => io.observe(el));
    addEventListener("scroll", skroll, { passive: true });
    mat();

    return () => {
      borta = true;
      removeEventListener("scroll", skroll);
      c.removeEventListener("webglcontextlost", tappad);
      bilder.da?.removeEventListener("load", nyDetalj.da);
      bilder.dz?.removeEventListener("load", nyDetalj.dz);
      ro.disconnect();
      avbrytVantan();
      io.disconnect();
      cancelAnimationFrame(id);
      avbryt.abort();
      avkodade.forEach((x) => x.close());
      gl?.stang();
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
