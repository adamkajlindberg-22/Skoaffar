"use client";

import type { Sko } from "@kardua/shopify";
import Image from "next/image";
import { piltangent } from "@/lib/rorelse";
import css from "./Skoval.module.css";

interface Props {
  skor: Pick<Sko, "handle" | "namn" | "bilder">[];
  vald: string | null;
  valj: (handle: string) => void;
  etikett: string;
}

/** Raden där man väljer vilken sko verktyget ska visa. */
export function Skoval({ skor, vald, valj, etikett }: Props) {
  return (
    <div className={css.rad} role="radiogroup" aria-label={etikett} onKeyDown={piltangent}>
      {skor.map((s, i) => (
        <button key={s.handle} type="button" role="radio" aria-checked={s.handle === vald} tabIndex={s.handle === vald || (!vald && i === 0) ? 0 : -1} onClick={() => valj(s.handle)}>
          <span className={css.bild}><Image src={s.bilder.kort} alt="" fill sizes="120px" quality={86} /></span>
          <span>{s.namn}</span>
        </button>
      ))}
    </div>
  );
}
