"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { klass } from "@/lib/form";
import css from "./Lampa.module.css";

interface Props {
  dag: ReactNode;
  /** null när skon saknar röntgenbild. Då visas bara fotot, utan lampa. */
  rontgen: ReactNode;
  /** Hela skon genomlyst. */
  hel: boolean;
  /** Var lampan vilar, i procent av ytan. */
  vila: { x: number; y: number };
  granser: { x: [number, number]; y: [number, number] };
  /** Lampans diameter som andel av ytans bredd. */
  storlek?: number;
  /** Lampan glider över skon en gång så att man förstår att den går att dra. */
  visa?: boolean;
  /** Då är lampan en lupp: det andra lagret visas så många gånger större. Den går även att styra med piltangenterna, och etiketten läses upp. */
  lupp?: { ganger: number; etikett: string };
  className?: string;
  /** Fotot är taget på skoväggen, med skon längst ner. */
  vagg?: boolean;
  children?: ReactNode;
}

const kl = (v: number, [a, b]: [number, number]) => Math.min(b, Math.max(a, v));

/** Lampan. Flyttas direkt på elementet, utan omritning, så att den följer fingret utan fördröjning. */
export function Lampa({ dag, rontgen, hel, vila, granser, storlek = 0.214, visa = true, lupp, className, vagg, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const rord = useRef(false);
  const ruta = useRef(0);
  const [tand, satt] = useState(false);
  const lyser = tand && rontgen !== null;
  const { x: vx, y: vy } = vila;
  const [x0, x1] = granser.x;

  const plats = useRef({ x: vx, y: vy });
  const stall = (x: number, y: number) => {
    const el = ref.current;
    if (!el) return;
    plats.current = { x, y };
    el.style.setProperty("--x", `${x}%`);
    el.style.setProperty("--y", `${y}%`);
  };

  /* Lampan tänds när röntgenbilden finns. Annars vore det en tom ring på långsamma nät. */
  useEffect(() => {
    const bild = ref.current?.querySelector<HTMLImageElement>("[data-slut] img");
    const klar = () => satt(true);
    if (!bild || (bild.complete && bild.naturalWidth > 0)) { klar(); return; }
    bild.addEventListener("load", klar);
    return () => bild.removeEventListener("load", klar);
  }, []);

  useEffect(() => {
    if (!lyser || !visa || hel || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    let id = 0;
    let start = 0;
    const tid = 3400;
    const steg = (t: number) => {
      if (rord.current) return;
      start ||= t;
      const p = Math.min(1, (t - start) / tid);
      const m = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      /* Från hälen till tån och tillbaka till vilan. */
      const vag = m < 0.72 ? x0 + (x1 - x0) * (m / 0.72) : x1 + (vx - x1) * ((m - 0.72) / 0.28);
      stall(vag, vy);
      if (p < 1) id = requestAnimationFrame(steg);
    };
    const o = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      o.disconnect();
      id = requestAnimationFrame(steg);
    }, { threshold: 0.5 });
    const vanta = setTimeout(() => o.observe(el), 700);
    return () => { clearTimeout(vanta); o.disconnect(); cancelAnimationFrame(id); };
  }, [lyser, visa, hel, vx, vy, x0, x1]);

  const flytta = (e: PointerEvent<HTMLDivElement>) => {
    if (hel || (e.target as Element).closest("a, button")) return;
    if (e.pointerType !== "mouse" && e.type === "pointermove" && e.buttons === 0) return;
    rord.current = true;
    const { clientX, clientY, pointerType } = e;
    const yta = e.currentTarget;
    cancelAnimationFrame(ruta.current);
    ruta.current = requestAnimationFrame(() => {
      const r = yta.getBoundingClientRect();
      /* På mobil ligger lampan ovanför fingret så att man ser vad man lyser på. */
      const lyft = pointerType === "touch" ? r.width * storlek * 0.42 : 0;
      stall(kl(((clientX - r.left) / r.width) * 100, granser.x), kl(((clientY - lyft - r.top) / r.height) * 100, granser.y));
    });
  };

  const tangent = (e: KeyboardEvent) => {
    const steg = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key];
    if (!steg) return;
    e.preventDefault();
    rord.current = true;
    stall(kl(plats.current.x + steg[0]!, granser.x), kl(plats.current.y + steg[1]!, granser.y));
  };

  return (
    <div
      ref={ref}
      className={klass(css.lampa, className)}
      data-hel={hel || undefined}
      data-vagg={vagg || undefined}
      data-slackt={!lyser || undefined}
      style={{ "--x": `${vx}%`, "--y": `${vy}%`, "--d": `${storlek * 100}%`, "--r": `${storlek * 50}cqw`, ...(lupp && { "--g": lupp.ganger }) } as CSSProperties}
      {...(lupp && { "data-lupp": "", role: "img", tabIndex: 0, "aria-label": lupp.etikett, onKeyDown: tangent })}
      onPointerDown={flytta}
      onPointerMove={flytta}
    >
      <div className={css.dag} data-start="">{dag}</div>
      <div className={css.rontgen} data-slut="">{lupp ? <div className={css.stor}>{rontgen}</div> : rontgen}</div>
      <div className={css.bana} aria-hidden="true"><div className={css.ring} /></div>
      {children}
    </div>
  );
}
