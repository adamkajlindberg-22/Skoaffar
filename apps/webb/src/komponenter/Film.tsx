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
/** På en låg telefon sänks bilden så här många punkter, så att texten får plats ovanför skon. Samma uträkning som --sank i Vaggen.module.css. */
const sankt = (h: number) => Math.min(34, Math.max(0, (600 - h) * 0.6));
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
    /* Avkodade rutor som väntar på att läggas på grafikkortet, en per bild. */
    let avkodade = new Map<number, ImageBitmap>();
    const pagar = new Set<number>();
    let avbryt = new AbortController();
    let mal = 0;
    let nu = -1;
    let id = 0;
    let senast = 0;
    let visad = "";
    let nara = false;
    let syns = true;
    let borta = false;
    let framme = "";
    const bilder = { da: el.querySelector<HTMLImageElement>("[data-start] img"), dz: el.querySelector<HTMLImageElement>("[data-slut] img") };

    const mat = () => {
      const r = el.getBoundingClientRect();
      const vag = r.height - innerHeight;
      const p = vag > 0 ? Math.min(1, Math.max(0, -r.top / vag)) : 0;
      const nytt = p.toFixed(4);
      if (nytt !== framme) { framme = nytt; el.style.setProperty("--p", nytt); }
      mal = Math.min(1, Math.max(0, (p - start) / (slut - start)));
      if (el.hasAttribute("data-sen") !== mal > 0.5) el.toggleAttribute("data-sen", mal > 0.5);
    };

    /* Fotot i 4K läggs in när sidan har en lugn stund, aldrig mitt i en skroll. */
    let skrollad = 0;
    const lugnt = async () => {
      const borjan = performance.now();
      while (!borta && performance.now() - skrollad < 140 && performance.now() - borjan < 1600) await new Promise((r) => setTimeout(r, 60));
      if ("requestIdleCallback" in window) await new Promise<void>((r) => requestIdleCallback(() => r(), { timeout: 400 }));
    };
    /** Stillbilden i den storlek som webbläsaren redan har valt för skärmen. Inget hämtas två gånger. */
    const laggDetalj = async (plats: "da" | "dz") => {
      const img = bilder[plats];
      if (!img || !gl) return;
      img.loading = "eager";
      try {
        await img.decode();
        const vald = img.currentSrc;
        await lugnt();
        const bild = await createImageBitmap(img);
        if (!borta && gl && vald === img.currentSrc) { gl.detalj(plats, bild); visad = ""; begar(); }
        bild.close();
      } catch { /* Utan stillbild visas bildrutan som den är. */ }
    };
    const platta = matchMedia("(max-aspect-ratio: 1/1) and (min-width: 40.0625em)");
    /* En telefon på bredden: bilden ligger mot överkanten, så att hela skon syns ovanför menyraden. Samma gräns som i Vaggen.module.css. */
    const liggande = matchMedia("(max-height: 520px) and (min-aspect-ratio: 5/4)");
    let hojd = 0.5;
    /** Andelen av det beskurna som ligger ovanför skärmen. Bilden är dubbelt så hög som den är bred. */
    const lag = () => { const { clientWidth: b, clientHeight: h } = c; return b > 0 && b <= h && 2 * b > h ? 1 - sankt(h) / (2 * b - h) : 1; };
    const nyDetalj = { da: () => void laggDetalj("da"), dz: () => void laggDetalj("dz") };

    const avkoda = async (i: number) => {
      const blob = blobbar[i];
      if (!blob || !gl || gl.har(i) || avkodade.has(i) || pagar.has(i)) return;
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
      let i = karta.tona ? Math.min(sista, Math.floor(lage)) : Math.round(lage);
      let mellan = karta.tona ? lage - i : 0;
      if (!gl.har(i) || (mellan > 0 && !gl.har(Math.min(sista, i + 1)))) {
        i = gl.narmast(lage);
        if (i < 0) return;
        mellan = 0;
      }
      const nasta = mellan > 0 ? Math.min(sista, i + 1) : i;
      const nytt = `${i} ${mellan.toFixed(3)} ${gl.har(0)} ${gl.har(sista)} ${c.width} ${c.height} ${hojd}`;
      if (nytt === visad) return;
      visad = nytt;
      const { b, h } = karta[format];
      const s = Math.max(c.width / b, c.height / h);
      const ub = c.width / (b * s);
      const uh = c.height / (h * s);
      gl.rita(i, nasta, mellan, sista, [ub, uh, (1 - ub) / 2, (1 - uh) * hojd]);
      if (el.dataset.film === undefined) el.dataset.film = "";
    };

    const steg = (tid: number) => {
      id = 0;
      if (!karta || !gl) return;
      const sista = karta.antal - 1;
      if (nu < 0) nu = mal * sista;
      /* Lika mjukt på 60 som på 120 bilder i sekunden. */
      const dt = Math.min(50, Math.max(4, tid - senast));
      senast = tid;
      const avstand = mal * sista - nu;
      nu += Math.abs(avstand) < 0.02 ? avstand : avstand * (1 - Math.exp(-dt / 84));
      const i = Math.round(nu);
      const fonster = karta[format].b > 1000 ? 4 : 8;
      /* Första och sista rutan är jämförelsen för detaljerna och ligger alltid kvar. */
      const behovs = (k: number) => k === 0 || k === sista || Math.abs(k - i) <= fonster + 2;
      gl.gallra(behovs);
      for (const [k, b] of avkodade) if (!behovs(k)) { b.close(); avkodade.delete(k); }
      /* En ruta per bild läggs på grafikkortet, den som ligger närmast. Då hinner skärmen alltid med. */
      let bast = -1;
      for (const k of avkodade.keys()) if (bast < 0 || Math.abs(k - nu) < Math.abs(bast - nu)) bast = k;
      if (bast >= 0) { const b = avkodade.get(bast)!; gl.lagg(bast, b); b.close(); avkodade.delete(bast); }
      for (let d = 0; d <= fonster; d++) { void avkoda(i + d); if (d) void avkoda(i - d); }
      void avkoda(0);
      void avkoda(sista);
      rita(nu);
      const vila = nu < 0.02 ? "start" : nu > sista - 0.02 ? "slut" : "";
      if (el.dataset.vila !== vila) el.dataset.vila = vila;
      if (avkodade.size || Math.abs(mal * sista - nu) > 0.001) begar();
    };
    const begar = () => { id ||= requestAnimationFrame(steg); };

    const hamta = async () => {
      const signal = avbryt.signal;
      const bas = `/film/${namn}`;
      try {
        const svar = await fetch(`${bas}/manifest.json`, { signal });
        if (!svar.ok) return;
        karta = (await svar.json()) as Filmkarta;
        if (!gl?.gar()) { el.dataset.lugn = ""; return; }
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
      visad = "";
      pagar.clear();
      gl?.tom();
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
      if (c.width !== b || c.height !== h) { c.width = b; c.height = h; }
      const nytt: Format = r.width / r.height <= 1 ? "hog" : "bred";
      if (nytt !== format) {
        format = nytt;
        if (nara) { nollstall(); void hamta(); }
      }
      hojd = nere ? (liggande.matches ? 0 : platta.matches ? 1 - SANK : lag()) : 0.5;
      mat();
      begar();
    };

    const skroll = () => { skrollad = performance.now(); if (syns) { mat(); begar(); } };
    /* Telefonen kan ta tillbaka grafikkortet när man byter app. Då visas stillbilden tills vi får det igen. */
    const tappad = (e: Event) => { e.preventDefault(); gl = null; delete el.dataset.film; };
    const tillbaka = () => {
      gl = skapaFilmduk(c);
      if (!gl?.gar()) { gl = null; return; }
      avkodade.forEach((x) => x.close());
      avkodade = new Map();
      pagar.clear();
      visad = "";
      nyDetalj.da();
      nyDetalj.dz();
      begar();
    };
    c.addEventListener("webglcontextlost", tappad);
    c.addEventListener("webglcontextrestored", tillbaka);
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
    /* Utanför skärmen räknas ingenting, så att bara en film i taget tar kraft. */
    const synlig = new IntersectionObserver(([e]) => { syns = !!e?.isIntersecting; mat(); begar(); });
    synlig.observe(el);
    addEventListener("scroll", skroll, { passive: true });
    mat();

    return () => {
      borta = true;
      removeEventListener("scroll", skroll);
      c.removeEventListener("webglcontextlost", tappad);
      c.removeEventListener("webglcontextrestored", tillbaka);
      bilder.da?.removeEventListener("load", nyDetalj.da);
      bilder.dz?.removeEventListener("load", nyDetalj.dz);
      ro.disconnect();
      avbrytVantan();
      io.disconnect();
      synlig.disconnect();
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
