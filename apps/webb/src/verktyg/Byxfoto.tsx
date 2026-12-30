"use client";

import { grad, type Plagg } from "@kardua/shopify";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Konstbild } from "@/komponenter/Konstbild";
import { klass } from "@/lib/form";
import css from "./Byxfoto.module.css";

/** Skorna som finns i fotot, i den ordning vi föredrar dem när flera går lika bra. */
export const iFotot = [["omvag", "konjak"], ["kvarter", "vit"], ["sent", "svart"], ["kaj", "marin"]] as const;
export type Fotosko = (typeof iFotot)[number][0];
export const fargen = Object.fromEntries(iFotot) as Record<Fotosko, (typeof iFotot)[number][1]>;
export const battre = (p: Plagg): Fotosko => iFotot.reduce((a, b) => (grad(p, b[1]) > grad(p, a[1]) ? b : a))[0];

/** Kontorsfotot där byxorna tar plaggets färg. Används i Matcha och Hjälp mig välja. */
export function Byxfoto({ ton, sko, text, className }: { ton: string; sko: Fotosko; text: string; className?: string }) {
  /* Utan masken lägger sig färgen över hela fotot. Den visas först när masken är hämtad. */
  const [mask, sattMask] = useState(false);
  const lager = useRef<HTMLDivElement>(null);
  /* På en färdigbyggd sida kan den ha hunnit komma innan någon lyssnade. */
  useEffect(() => { const i = lager.current?.querySelector("img"); if (i?.complete && i.naturalWidth) i.decode().then(() => sattMask(true), () => {}); }, []);
  return (
  <div className={klass(css.foto, className)} role="img" aria-label={text} style={{ "--ton": ton } as CSSProperties}>
    <Skolager sko={sko} />
    <div ref={lager} className={css.byxor} data-klar={mask || undefined}><Lager fil="matcha-mask" forst klar={() => sattMask(true)} /></div>
  </div>
  );
}

const Lager = ({ fil, forst, klar }: { fil: string; forst?: boolean; klar?: () => void }) => (
  <Konstbild forst={forst} bred={{ src: `/bilder/${fil}.webp`, b: 5120, h: 2880 }} hog={{ src: `/bilder/${fil}-telefon.webp`, b: 2000, h: 2000 }} alt="" sizes="max(100vw, 120vh)" hogSizes="100vw" klar={klar} />
);

/** Den nya skon hämtas färdigt innan den gamla tonas bort, så att golvet aldrig blinkar. */
function Skolager({ sko }: { sko: Fotosko }) {
  const [hamtade, hamta] = useState<Fotosko[]>([sko]);
  const [laddade, ladda] = useState<Fotosko[]>([sko]);
  if (!hamtade.includes(sko)) hamta([...hamtade, sko]);
  const [visas, visa] = useState<Fotosko>(sko);
  if (visas !== sko && laddade.includes(sko)) visa(sko);
  return hamtade.map((h, i) => <div key={h} className={css.lager} data-syns={h === visas || undefined}><Lager fil={`matcha-${h}`} forst={!i} klar={() => ladda((l) => (l.includes(h) ? l : [...l, h]))} /></div>);
}
