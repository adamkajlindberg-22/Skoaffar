"use client";

import type { Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import Image, { getImageProps } from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Tradning } from "@/komponenter/Snore";
import { klass, kortnamn } from "@/lib/form";
import { krympFoto } from "@/lib/hylla";
import { piltangent } from "@/lib/rorelse";
import { lasLjus } from "@/lib/ljus";
import { sparaFil } from "@/lib/sparafil";
import type { Lage, Stallvy } from "@/lib/stall";
import { narDetArDags } from "@/lib/dags";
import { delaFil } from "@/lib/dela";
import css from "./Stall.module.css";
import studio from "./Studio.module.css";
import v from "./Verktyg.module.css";

type Skoval = Pick<Sko, "handle" | "namn" | "bilder" | "kategori" | "modell">;
const platser = {
  kullersten: { src: "/bilder/plats-kullersten.webp", lage: { x: 0.55, y: 0.7, storlek: 0.3, vrid: 0.35, luta: 0.24, sol: -0.8, motljus: true, par: true } },
  trappa: { src: "/bilder/plats-trappa.webp", lage: { x: 0.45, y: 0.76, storlek: 0.2, vrid: -0.75, luta: 0.42, sol: -0.2, par: true } },
  tra: { src: "/bilder/plats-tra.webp", lage: { x: 0.52, y: 0.76, storlek: 0.27, vrid: 0.5, luta: 0.26, sol: -0.5, motljus: true, par: true } },
  sno: { src: "/bilder/plats-sno.webp", lage: { x: 0.45, y: 0.72, storlek: 0.3, vrid: -0.4, luta: 0.2, sol: -0.9, par: true } },
} as const satisfies Record<string, { src: string; lage: Lage }>;
type Plats = keyof typeof platser;
const platsnamn = Object.keys(platser) as Plats[];
const EGET: Lage = { x: 0.5, y: 0.66, storlek: 0.36, vrid: 0.4, luta: 0.45, sol: -0.6, par: true };
/** På telefon visas en kvadrat ur fotot, så att skon blir stor nog att ta i. Fokus är mitten av kvadraten, i delar av bredden. */
const fokus: Record<Plats, number> = { kullersten: 0.5, trappa: 0.44, tra: 0.5, sno: 0.46 };
const utsnitt = (f: number, b: number, h: number) => ({ x: Math.min(b - h, Math.max(0, f * b - h / 2)), sida: h });
/** Samma ställe och samma storlek i verkligheten, men räknat i kvadraten. */
function iKvadrat(p: Plats): Lage {
  const l = platser[p].lage;
  const { x, sida } = utsnitt(fokus[p], 16, 9);
  return { ...l, x: (l.x * 16 - x) / sida, storlek: Math.min(0.62, (l.storlek * 16) / sida) };
}
const mellan = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/* Fotot och skons plats ligger kvar medan man tittar på andra sidor. De sparas aldrig, så de är borta när sidan laddas om. */
let minne: { plats: Plats | "ditt"; foto: string | null; lage: Lage; kvadrat: boolean } | null = null;

/** Skon i 3D i kundens eget foto, eller på en av våra platser. Allt händer i webbläsaren. */
export function Stall({ skor, vald, valjare }: { skor: Skoval[]; vald: string; valjare: ReactNode }) {
  const t = useTranslations("studion.stall");
  const [plats, sattPlats] = useState<Plats | "ditt">(minne?.plats ?? "kullersten");
  const [foto, sattFoto] = useState<string | null>(minne?.foto ?? null);
  const [lage, sattLage] = useState<Lage>(minne?.lage ?? platser.kullersten.lage);
  /* Platsen hör ihop med fotots form, så formen minns vi också. Annars ställs skon om när man kommer tillbaka. */
  const [kvadrat, sattKvadrat] = useState(minne?.kvadrat ?? false);
  useEffect(() => { minne = { plats, foto, lage, kvadrat }; }, [plats, foto, lage, kvadrat]);
  const [status, sattStatus] = useState<"vantar" | "klar" | "fel">("vantar");
  const [sparar, sattSparar] = useState(false);
  const [fotofel, sattFotofel] = useState(false);
  const duk = useRef<HTMLCanvasElement>(null);
  const bild = useRef<HTMLImageElement>(null);
  const fil = useRef<HTMLInputElement>(null);
  const vy = useRef<Stallvy | null>(null);
  const fingrar = useRef(new Map<number, { x: number; y: number }>());
  const sko = skor.find((s) => s.handle === vald)!;
  const startFor = (p: Plats | "ditt", k = kvadrat): Lage => (p === "ditt" ? EGET : k ? iKvadrat(p) : platser[p].lage);
  useEffect(() => {
    const m = matchMedia("(max-width: 56.1875em) and (max-aspect-ratio: 1/1)");
    const f = () => { sattKvadrat(m.matches); if (plats !== "ditt") sattLage((l) => ({ ...startFor(plats, m.matches), par: l.par })); };
    if (m.matches !== kvadrat) f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  });

  useEffect(() => {
    let borta = false;
    const c = duk.current!;
    const avbryt = narDetArDags(c, () => {
      import("@/lib/stall").then(({ skapaStall }) => { if (!borta) { vy.current = skapaStall(c); sattStatus((s) => (s === "fel" ? "vantar" : s)); sattRedo(true); } }).catch(() => { if (!borta) sattStatus("fel"); });
    });
    return () => { borta = true; avbryt(); vy.current?.stang(); vy.current = null; sattRedo(false); };
  }, []);
  const [redo, sattRedo] = useState(false);
  useEffect(() => {
    if (!redo || !sko.modell) return;
    let borta = false;
    sattStatus("vantar");
    vy.current?.byt(sko.modell).then(() => { if (!borta) sattStatus("klar"); }, () => { if (!borta) sattStatus("fel"); });
    return () => { borta = true; };
  }, [redo, sko.modell]);
  useEffect(() => vy.current?.stall(lage), [lage, redo]);

  const ljusFran = (l: Lage) => { const b = bild.current; if (b?.complete && b.naturalWidth) {
    /* Bilden kan visas beskuren, men ljuset läses ur hela fotot. */
    const u = kvadrat && plats !== "ditt" ? utsnitt(fokus[plats], b.naturalWidth, b.naturalHeight) : null;
    vy.current?.ljus(lasLjus(b, u ? (u.x + l.x * u.sida) / b.naturalWidth : l.x, l.y));
  } };
  useEffect(() => { if (redo) ljusFran(lage); }, [redo, lage.x, lage.y, kvadrat]); // eslint-disable-line react-hooks/exhaustive-deps

  const valj = (p: Plats | "ditt") => {
    if (p === "ditt" && !foto) return fil.current?.click();
    sattPlats(p);
    sattLage((l) => ({ ...startFor(p), par: l.par }));
  };
  const oppna = async (f: File | undefined) => {
    if (!f) return;
    try { sattFoto(await krympFoto(f, 2600)); sattPlats("ditt"); sattLage((l) => ({ ...EGET, par: l.par })); sattFotofel(false); } catch { sattFotofel(true); }
  };
  /* På en långsam telefon hinner man välja ett foto innan sidan har vaknat. Då ligger det redan i fältet. */
  useEffect(() => { const f = fil.current; if (f?.files?.length) { void oppna(f.files[0]); f.value = ""; } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const andra = (a: Partial<Lage> | ((l: Lage) => Partial<Lage>)) => sattLage((l) => {
    const n = { ...l, ...(typeof a === "function" ? a(l) : a) };
    return { ...n, x: mellan(n.x, 0.02, 0.98), y: mellan(n.y, 0.05, 0.98), storlek: mellan(n.storlek, 0.08, 0.9), luta: mellan(n.luta, 0.03, 1.4) };
  });

  const ner = (e: PointerEvent<HTMLCanvasElement>) => { e.currentTarget.setPointerCapture(e.pointerId); fingrar.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
  const ror = (e: PointerEvent<HTMLCanvasElement>) => {
    const f = fingrar.current;
    const forra = f.get(e.pointerId);
    if (!forra) return;
    const nu = { x: e.clientX, y: e.clientY };
    const annat = [...f].find(([id]) => id !== e.pointerId)?.[1];
    f.set(e.pointerId, nu);
    const { clientWidth: b, clientHeight: h } = e.currentTarget;
    const halva = annat ? 0.5 : 1;
    const dx = ((nu.x - forra.x) / b) * halva;
    const dy = ((nu.y - forra.y) / h) * halva;
    if (!annat) return andra((l) => ({ x: l.x + dx, y: l.y + dy }));
    const langd = (p: { x: number; y: number }) => Math.max(20, Math.hypot(p.x - annat.x, p.y - annat.y));
    const vinkel = (p: { x: number; y: number }) => Math.atan2(p.y - annat.y, p.x - annat.x);
    const vridning = Math.atan2(Math.sin(vinkel(nu) - vinkel(forra)), Math.cos(vinkel(nu) - vinkel(forra)));
    andra((l) => ({ x: l.x + dx, y: l.y + dy, storlek: l.storlek * (langd(nu) / langd(forra)), vrid: l.vrid - vridning }));
  };
  const upp = (e: PointerEvent<HTMLCanvasElement>) => { fingrar.current.delete(e.pointerId); };
  const tangent = (e: KeyboardEvent) => {
    const steg: Record<string, (l: Lage) => Partial<Lage>> = {
      ArrowLeft: (l) => ({ x: l.x - 0.02 }), ArrowRight: (l) => ({ x: l.x + 0.02 }), ArrowUp: (l) => ({ y: l.y - 0.02 }), ArrowDown: (l) => ({ y: l.y + 0.02 }),
      "+": (l) => ({ storlek: l.storlek * 1.06 }), "-": (l) => ({ storlek: l.storlek / 1.06 }),
    };
    const gor = steg[e.key];
    if (gor) { e.preventDefault(); andra(gor); }
  };

  const gorBild = async (): Promise<Blob | null> => {
    const b = bild.current;
    if (!b || !vy.current) return null;
    /* En egen kopia i full storlek. Den som visas kan vara mindre på en telefon. */
    const stor = new window.Image();
    stor.src = plats === "ditt" ? foto! : platser[plats].src;
    await stor.decode();
    const { naturalWidth: b0, naturalHeight: h0 } = stor;
    const u = kvadrat && plats !== "ditt" ? utsnitt(fokus[plats], b0, h0) : { x: 0, sida: b0 };
    const c = document.createElement("canvas");
    c.width = Math.min(3840, u.sida);
    c.height = Math.round((c.width * h0) / u.sida);
    const g = c.getContext("2d")!;
    g.drawImage(stor, u.x, 0, u.sida, h0, 0, 0, c.width, c.height);
    g.drawImage(vy.current.rita(c.width, c.height), 0, 0);
    return new Promise((klar) => c.toBlob(klar, "image/jpeg", 0.92));
  };
  const namnet = `kardua-${sko.handle}.jpg`;
  const ut = async (hur: "spara" | "dela") => {
    sattSparar(true);
    try {
      const blob = await gorBild();
      if (!blob) return;
      const f = new File([blob], namnet, { type: "image/jpeg" });
      if (hur === "spara" || !(await delaFil(f))) await sparaFil(blob, namnet);
    } finally { sattSparar(false); }
  };
  const kanDela = redo && typeof navigator !== "undefined" && "canShare" in navigator;
  const reglage = (falt: "vrid" | "luta" | "storlek" | "sol", min: number, max: number, etikett: string, hjalp?: string) => (
    <label className={css.reglage}>
      <span>{etikett}{hjalp && <span className="dold"> {hjalp}</span>}</span>
      <input type="range" min={min} max={max} step={(max - min) / 200} value={lage[falt]} aria-valuetext={falt === "vrid" || falt === "luta" ? `${Math.round((lage[falt] * 180) / Math.PI)}°` : `${Math.round(lage[falt] * 100)} %`} onChange={(e) => andra({ [falt]: Number(e.target.value) })} />
    </label>
  );
  const bredd = plats === "ditt" ? null : getImageProps({ src: platser[plats].src, alt: "", width: 3840, height: 2160, sizes: "(min-width: 900px) 55vw, 178vw", quality: 86 }).props;

  return (
    <div className={studio.studio}>
      <div className={`${studio.scen} ${css.kolumn}`}>
        <div className={css.scen} data-plats={bredd ? "" : undefined} style={plats === "ditt" ? undefined : { "--fokus": `${(utsnitt(fokus[plats], 16, 9).x / 7) * 100}%` } as CSSProperties} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void oppna(e.dataTransfer.files[0]); }}>
          {bredd
            ? <img {...bredd} ref={bild} key={plats} alt="" loading="eager" onLoad={() => ljusFran(lage)} />
            /* eslint-disable-next-line @next/next/no-img-element -- fotot finns bara i den här webbläsaren */
            : <img ref={bild} key={foto} src={foto!} alt="" onLoad={() => ljusFran(lage)} />}
          <canvas ref={duk} tabIndex={0} role="application" aria-label={t("etikett", { sko: sko.namn })} data-klar={status === "klar" || undefined} onPointerDown={ner} onPointerMove={ror} onPointerUp={upp} onPointerCancel={upp} onKeyDown={tangent} />
          {status === "vantar" && <div className={css.vantar}><Tradning text={t("hamtar")} /></div>}
        </div>
        {status === "fel" ? <p className={klass("fel", css.under)} role="alert">{t("fel")}</p> : <p className={klass("tyst", css.under)}><span className={css.finger}>{t("dra")}</span><span className={css.mus}>{t("draMus")}</span></p>}
      </div>
      <div className={studio.val}>
        <div className="falt">
          <span className="etikett" id="stplats">{t("var")}</span>
          <div className={css.platser} role="radiogroup" aria-labelledby="stplats" onKeyDown={piltangent}>
            <button type="button" role="radio" aria-checked={plats === "ditt"} tabIndex={plats === "ditt" ? 0 : -1} onClick={() => valj("ditt")}>
              {/* eslint-disable-next-line @next/next/no-img-element -- fotot finns bara i den här webbläsaren */}
              <span className={css.eget}>{foto ? <img src={foto} alt="" /> : <b aria-hidden="true">+</b>}</span>{t("ditt")}
            </button>
            {platsnamn.map((p) => (
              <button key={p} type="button" role="radio" aria-checked={p === plats} tabIndex={p === plats ? 0 : -1} onClick={() => valj(p)}>
                <span><Image src={platser[p].src} alt="" fill sizes="256px" quality={75} /></span>{t(`plats.${p}`)}
              </button>
            ))}
          </div>
          <input ref={fil} type="file" accept="image/*" hidden onChange={(e) => { void oppna(e.target.files?.[0]); e.target.value = ""; }} />
          {foto && <button type="button" className="textknapp" onClick={() => fil.current?.click()}>{t("bytDitt")}</button>}
          {fotofel && <p className="fel" role="alert">{t("fotofel")}</p>}
        </div>
        {valjare}
        <div className="falt">
          <span className="etikett" id="stantal">{t("antal")}</span>
          <div className={v.val} role="radiogroup" aria-labelledby="stantal" onKeyDown={piltangent}>
            {([true, false] as const).map((p) => <button key={String(p)} type="button" role="radio" aria-checked={lage.par === p} tabIndex={lage.par === p ? 0 : -1} onClick={() => andra({ par: p })}>{t(p ? "par" : "en")}</button>)}
          </div>
        </div>
        <div className={css.reglagen}>
          {reglage("vrid", -3.1416, 3.1416, t("vrid"))}
          {reglage("storlek", 0.08, 0.9, t("storlek"))}
          {reglage("luta", 0.03, 1.4, t("luta"))}
          {reglage("sol", -1, 1, t("ljus"), t("ljusHjalp"))}
        </div>
        <div className={v.rad}>
          <button type="button" className="knapp" disabled={status !== "klar" || sparar} onClick={() => void ut("spara")}>{t(sparar ? "sparar" : "spara")}</button>
          {kanDela && <button type="button" className="textknapp" disabled={status !== "klar" || sparar} onClick={() => void ut("dela")}>{t("dela")}</button>}
          <button type="button" className="textknapp" onClick={() => sattLage((l) => ({ ...startFor(plats), par: l.par }))}>{t("stallRatt")}</button>
          <Link href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle } }} className="textknapp">{t("tillSkon", { sko: kortnamn(sko.namn) })}</Link>
          {sko.modell && <Link href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle }, query: { golv: "" } }} className="textknapp">{t("golvet")}</Link>}
        </div>
        <p className="liten tyst">{t("markning")}</p>
      </div>
    </div>
  );
}
