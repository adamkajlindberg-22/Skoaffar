"use client";

import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { ViewTransition } from "react";
import { Link } from "@/i18n/navigation";
import { klass, visaPris } from "@/lib/form";
import { useFotpass } from "@/lib/kund";
import { basta, exempelfot, harMatt } from "@/lib/passa";
import css from "./Skokort.module.css";

/** Var skorna står i det breda fotot. Där beskärs bilden i en hög ruta. */
export const parfokus: Record<Sko["kategori"], string> = { sneakers: "64% 72%", kangor: "66% 54%", ballerinor: "68% 66%", loafers: "50% 60%", pumps: "50% 60%", lopskor: "50% 60%" };

/** Det kortet behöver veta. Resten av skon stannar på servern. */
export type Kortsko = Pick<Sko, "handle" | "namn" | "kategori" | "typ" | "alt" | "pris" | "forePris" | "storlekar" | "granser" | "bilder" | "exempel">;

interface Props {
  sko: Kortsko;
  stor?: boolean;
  forst?: boolean;
  /** Visar domen för exempelfoten innan kunden har mätt sig. */
  medExempel?: boolean;
  sizes?: string;
  className?: string;
}

/** Kortet visar bild, namn, pris och vilken storlek som sitter. Inget annat. */
export function Skokort({ sko, stor = false, forst = false, medExempel = false, sizes = "(min-width: 1100px) 25vw, (min-width: 700px) 33vw, 50vw", className }: Props) {
  const t = useTranslations("passning");
  const sprak = useLocale() as "sv" | "en";
  const pass = useFotpass();
  const par = pass?.par ?? (medExempel ? exempelfot : null);
  const b = par ? basta(sko as Sko, par) : null;
  const eu = (n: number) => String(n).replace(".", sprak === "sv" ? "," : ".");
  const dom = !par ? null : !harMatt(sko as Sko) ? t("saknas") : b && b.passning === "sitter" ? t("sitter", { storlek: eu(b.storlek.eu) }) : t("ingenSitter");
  return (
    <article className={klass(css.kort, stor && css.stor, className)}>
      <Link href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle } }}>
        <span className={css.bild}>
          <ViewTransition name={`sko-${sko.handle}`} share="sko" default="none">
            <Image src={stor ? sko.bilder.par : sko.bilder.kort} alt={sko.alt[sprak]} fill sizes={sizes} quality={86} preload={forst} style={stor ? { objectPosition: parfokus[sko.kategori] } : undefined} />
          </ViewTransition>
        </span>
        <span className={css.rad}>
          <span className="stark">{sko.namn}</span>
          <span className={css.pris}>{sko.forePris && <s>{visaPris(sko.forePris, sprak)}</s>} {visaPris(sko.pris, sprak)}</span>
        </span>
        <span className={klass(css.dom, b?.passning === "sitter" && css.sitter)}>{dom ?? " "}</span>
      </Link>
    </article>
  );
}
