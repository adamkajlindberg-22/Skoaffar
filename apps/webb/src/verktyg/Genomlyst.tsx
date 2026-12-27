"use client";

import type { Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Tradning } from "@/komponenter/Snore";
import { narDetArDags } from "@/lib/dags";
import { fotfil } from "@/lib/fotfil";
import type { Skovy } from "@/lib/tre";
import egen from "./Rontgen.module.css";

/** Skon genomlyst i 3D med kundens fot i. Foten har rätt längd för den storlek som är vald. */
export function Genomlyst({ sko, fot, inre, hel }: { sko: Pick<Sko, "namn" | "modell" | "typ">; /** Fotens längd i mm. */ fot: number; /** Skons längd inuti i mm. */ inre: number; /** Visa skon i dagsljus i stället. */ hel: boolean }) {
  const t = useTranslations("rontgen");
  const duk = useRef<HTMLCanvasElement>(null);
  const vy = useRef<Skovy | null>(null);
  const [status, sattStatus] = useState<"vantar" | "klar" | "fel">("vantar");
  useEffect(() => {
    let borta = false;
    const c = duk.current!;
    sattStatus("vantar");
    const avbryt = narDetArDags(c, () => {
      import("@/lib/tre")
        .then(({ skapaSkovy }) => skapaSkovy(c, sko.modell!, "rontgen", { fotfil: fotfil(sko.typ) }))
        .then((v) => { if (borta) v.stang(); else { vy.current = v; sattStatus("klar"); } })
        .catch(() => { if (!borta) sattStatus("fel"); });
    });
    return () => { borta = true; avbryt(); vy.current?.stang(); vy.current = null; };
  }, [sko.modell, sko.typ]);
  useEffect(() => vy.current?.fot(fot / inre), [fot, inre, status]);
  useEffect(() => vy.current?.lage(hel ? "dag" : "rontgen"), [hel, status]);
  return (
    <div className={egen.tre}>
      <canvas
        ref={duk} role="img" tabIndex={0} aria-label={t("alt3d", { namn: sko.namn, fot })}
        onKeyDown={(e) => { const d = e.key === "ArrowLeft" ? -0.4 : e.key === "ArrowRight" ? 0.4 : 0; if (d) { e.preventDefault(); vy.current?.snurra(d); } }}
      />
      {status === "vantar" && <div className={egen.vantar}><Tradning text={t("hamtar")} /></div>}
      {status === "fel" && <p className={egen.vantar} role="alert">{t("fel3d")}</p>}
    </div>
  );
}
