"use client";

import type { Snorning } from "@kardua/passform";
import { useEffect, useMemo, useRef } from "react";
import { arUnderst, bitar, DUK, FOTO, ritaBit } from "@/snorning/rita";
import { arLugn } from "@/lib/rorelse";
import css from "./Snorning.module.css";

/** Så lång tid tar det att dra snöret en gång över foten, i millisekunder. */
const DRAG = { hela: 210, steg: 420 };

const ladda = (src: string) => new Promise<HTMLImageElement>((klar, fel) => { const i = new Image(); i.onload = () => klar(i); i.onerror = fel; i.src = src; });
let vaven: Promise<HTMLImageElement> | null = null;

export interface Visning {
  /** Visa så många steg av beskrivningen. */
  till: number;
  /** Börja här och dra snöret fram till dit. Samma som till: visa direkt. */
  fran: number;
  /** Ett nytt tal startar om rörelsen. */
  gang: number;
}

/**
 * Snöret på fotot. Två dukar: under lädret och ovanpå. Det som är färdigt ligger kvar på en egen duk,
 * så att varje ruta bara ritar biten som dras just nu.
 */
export function Snorduk({ snorning, visning, vidSteg }: { snorning: Snorning; visning: Visning; vidSteg?: (steg: number) => void }) {
  const ram = useRef<HTMLDivElement>(null);
  const alla = useMemo(() => bitar(snorning), [snorning]);
  const meddela = useRef(vidSteg);
  useEffect(() => { meddela.current = vidSteg; });

  useEffect(() => {
    const el = ram.current;
    if (!el) return;
    const dukar = [...el.querySelectorAll("canvas")] as [HTMLCanvasElement, HTMLCanvasElement];
    const fasta = dukar.map(() => document.createElement("canvas")) as [HTMLCanvasElement, HTMLCanvasElement];
    let rutan = 0, slut = false, vav: HTMLImageElement | null = null, skala = 0;
    const antal = alla.findIndex((x) => x.steg >= visning.till);
    const mal = antal === -1 ? alla.length : antal;
    const start = alla.findIndex((x) => x.steg >= visning.fran);
    let nu = arLugn() || visning.fran >= visning.till ? mal : start === -1 ? mal : start;
    let borjan = 0, steget = -1;
    const takt = visning.till - visning.fran > 1 ? DRAG.hela : DRAG.steg;

    const penna = (c: HTMLCanvasElement) => { const p = c.getContext("2d")!; p.setTransform(skala, 0, 0, skala, -DUK.x * skala, -DUK.y * skala); return p; };
    const rita = (c: HTMLCanvasElement, i: number, hur: number) => ritaBit(penna(c), vav!, alla[i]!.bit, hur, skala);
    const kopiera = () => dukar.forEach((d, i) => { const p = d.getContext("2d")!; p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, d.width, d.height); if (d.width) p.drawImage(fasta[i]!, 0, 0); });
    const lager = (i: number) => (arUnderst(alla[i]!.bit) ? 0 : 1);
    const stegNu = (i: number) => { const s = alla[Math.min(i, mal - 1)]?.steg ?? 0; if (s !== steget) { steget = s; meddela.current?.(s); } };

    const matt = () => {
      const b = Math.round(el.clientWidth * Math.min(3, devicePixelRatio));
      if (!b || !vav) return;
      skala = b / DUK.b;
      for (const c of [...dukar, ...fasta]) { c.width = b; c.height = Math.round(DUK.h * skala); }
      for (let i = 0; i < nu; i++) rita(fasta[lager(i)], i, 1);
      kopiera();
    };
    const ruta = (t: number) => {
      if (slut) return;
      borjan ||= t;
      stegNu(nu);
      const { bit } = alla[nu]!;
      const hur = bit.tid === 0 ? 1 : Math.min(1, (t - borjan) / (bit.tid * takt));
      const l = lager(nu);
      if (hur >= 1) { rita(fasta[l], nu, 1); nu++; borjan = t; kopiera(); } else { kopiera(); rita(dukar[l], nu, 1 - (1 - hur) ** 1.8); }
      if (nu < mal) rutan = requestAnimationFrame(ruta); else stegNu(mal);
    };
    const vakt = new ResizeObserver(matt);
    void (vaven ??= ladda("/bilder/snorvav.webp")).then((v) => {
      if (slut) return;
      vav = v;
      vakt.observe(el);
      matt();
      if (nu < mal) rutan = requestAnimationFrame(ruta); else stegNu(mal);
    }, () => { vaven = null; });
    return () => { slut = true; cancelAnimationFrame(rutan); vakt.disconnect(); };
  }, [alla, visning]);

  const pr = (v: number, av: number) => `${(v / av) * 100}%`;
  return (
    <div ref={ram} className={css.duk} style={{ left: pr(DUK.x, FOTO.b), top: pr(DUK.y, FOTO.h), width: pr(DUK.b, FOTO.b), height: pr(DUK.h, FOTO.h) }} aria-hidden="true">
      <canvas /><canvas />
    </div>
  );
}
