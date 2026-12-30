"use client";

import { lasPlagg, type Plagg } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Ruta } from "@/komponenter/Ruta";
import { synligt } from "@/lib/synligt";
import css from "./Matcha.module.css";
import { Tyg } from "./Tyg";

type Last = { x: number; y: number; ton: string; plagg: Plagg };

/** Kunden fotar plagget och trycker på det. Färgen läses i webbläsaren, och fotot skickas aldrig någonstans. */
export function Plaggfoto({ oppen, stang, klar }: { oppen: boolean; stang: () => void; klar: (plagg: Plagg, ton: string) => void }) {
  const t = useTranslations("matcha");
  return <Ruta oppen={oppen} stang={stang} rubrik={t("foto.rubrik")}><Innehall klar={klar} /></Ruta>;
}

function Innehall({ klar }: { klar: (plagg: Plagg, ton: string) => void }) {
  const t = useTranslations("matcha");
  const f = useTranslations("fraga");
  const duk = useRef<HTMLCanvasElement>(null);
  const [bild, sattBild] = useState<ImageBitmap | null>(null);
  const [last, sattLast] = useState<Last | null>(null);
  const [fel, sattFel] = useState(false);

  const las = (x: number, y: number) => {
    const c = duk.current!;
    const [px, py] = [Math.min(0.99, Math.max(0.01, x)), Math.min(0.99, Math.max(0.01, y))];
    const r = Math.max(3, Math.round(c.width * 0.018));
    const d = c.getContext("2d", { willReadFrequently: true })!.getImageData(Math.round(px * c.width) - r, Math.round(py * c.height) - r, 2 * r, 2 * r).data;
    /* Medianen, så att en söm, en knapp eller en glänta i vecket inte drar med sig färgen. */
    const median = (k: number) => { const v: number[] = []; for (let i = k; i < d.length; i += 4) if (d[i - k + 3]) v.push(d[i]!); return v.sort((a, b) => a - b)[v.length >> 1] ?? 0; };
    const rgb = [median(0), median(1), median(2)] as [number, number, number];
    /* Tyg i ett foto är oftast lite mörkare än i dagsljus, och på byxorna i vårt foto läggs skuggorna på en gång till. */
    sattLast({ x: px, y: py, plagg: lasPlagg(...rgb), ton: `rgb(${rgb.map((v) => Math.round(Math.min(245, v * 1.12 + 4))).join(" ")})` });
  };

  useEffect(() => {
    if (!bild || !duk.current) return;
    const c = duk.current;
    const k = Math.min(1, 1200 / Math.max(bild.width, bild.height));
    c.width = Math.round(bild.width * k);
    c.height = Math.round(bild.height * k);
    c.getContext("2d", { willReadFrequently: true })!.drawImage(bild, 0, 0, c.width, c.height);
    las(0.5, 0.5);
    return () => bild.close();
  }, [bild]);

  const ta = async (fil?: File) => {
    if (!fil) return;
    try { sattBild(await createImageBitmap(fil, { imageOrientation: "from-image" })); sattFel(false); } catch { sattFel(true); }
  };
  const flytta = (e: KeyboardEvent) => {
    const steg = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (!steg || !last) return;
    e.preventDefault();
    las(last.x + steg[0] * 0.04, last.y + steg[1] * 0.04);
  };
  const valjare = (
    <label className={bild ? "knapp knapp-ram" : "knapp"}>
      {t(bild ? "foto.annat" : "foto.valj")}
      <input type="file" accept="image/*" className="dold" onChange={(e) => { void ta(e.target.files?.[0]); e.target.value = ""; }} />
    </label>
  );
  return (
    <div className={css.plaggfoto}>
      <p>{t("foto.text")}</p>
      {bild && (
        <div className={css.duk} role="application" aria-label={t("foto.punkt")} tabIndex={0} data-fokus="" onKeyDown={flytta}
          onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(); las((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }}>
          <canvas ref={duk} />
          {last && <span className={css.punkt} style={{ left: `${last.x * 100}%`, top: `${last.y * 100}%`, background: last.ton }} />}
        </div>
      )}
      {bild && last && (
        <>
          <div className={css.last} role="status"><div><Tyg ton={last.ton} /></div><p className="stark">{t("foto.last", { plagg: t(`plagg.${last.plagg}`).toLowerCase() })}</p></div>
          <button type="button" className="knapp knapp-full" onClick={() => klar(last.plagg, last.ton)}>{t("foto.anvand")}</button>
        </>
      )}
      {fel && <p ref={synligt} className="fel" role="alert">{f("fel.bild")}</p>}
      {valjare}
      {bild && <p className="liten tyst">{t("foto.ljus")}</p>}
    </div>
  );
}
