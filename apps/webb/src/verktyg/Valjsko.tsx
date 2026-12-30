"use client";

import type { Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { useCallback, useState, type ReactNode } from "react";
import { Ruta } from "@/komponenter/Ruta";
import { Skobild } from "@/komponenter/Skobild";
import { klass } from "@/lib/form";
import type { Skorna } from "@/lib/katalog";
import { Skolista } from "./Skolista";
import css from "./Valjsko.module.css";

type Delar = Skorna & { oppen: boolean; stang: () => void; rubrik: string; vald: string | null; valj: (handle: string) => void; children?: ReactNode };

/** Rutan där man väljer en sko bland alla. children står överst, för det som inte är en sko i butiken. */
export const Valjsko = ({ oppen, stang, rubrik, vald, valj, children, ...skorna }: Delar) => (
  <Ruta oppen={oppen} stang={stang} rubrik={rubrik}>
    {children}
    <Skolista {...skorna} vald={vald} valj={(s) => { valj(s.handle); stang(); }} />
  </Ruta>
);

const Miniatyr = ({ sko }: { sko: Pick<Sko, "bilder"> }) => <span className={css.mini}><Skobild bilder={sko.bilder} ruta={1} alt="" sizes="56px" quality={86} /></span>;

interface Falt extends Skorna {
  id: string;
  etikett: string;
  vald: string | null;
  valj: (handle: string | null) => void;
  /** Texten när ingen sko är vald. Finns den går valet att ta bort. */
  tomt?: string;
  className?: string;
}

/** Fältet där den valda skon står. Ett tryck öppnar alla skor att välja bland. */
export function Skofalt({ id, etikett, vald, valj, tomt, className, ...skorna }: Falt) {
  const t = useTranslations("skoval");
  const [oppen, oppna] = useState(false);
  const stang = useCallback(() => oppna(false), []);
  const sko = skorna.skor.find((s) => s.handle === vald);
  return (
    <div className={klass("falt", css.omslag, className)}>
      <span className="etikett" id={`${id}-etikett`}>{etikett}</span>
      <button type="button" id={id} className={klass("inmatning", css.falt)} aria-haspopup="dialog" aria-labelledby={`${id}-etikett ${id}`} onClick={() => oppna(true)}>
        {sko && <Miniatyr sko={sko} />}
        <span className={css.namn}>{sko?.namn ?? tomt}</span>
        <span className={css.byt} aria-hidden="true">{t(sko ? "byt" : "valj")}</span>
      </button>
      <Valjsko {...skorna} oppen={oppen} stang={stang} rubrik={etikett} vald={vald} valj={valj}>
        {tomt && sko && <button type="button" className={klass("knapp knapp-ram", css.tomt)} onClick={() => { valj(null); stang(); }}>{tomt}</button>}
      </Valjsko>
    </div>
  );
}
