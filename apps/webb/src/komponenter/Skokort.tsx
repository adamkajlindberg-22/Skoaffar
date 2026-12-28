"use client";

import type { Fotpar } from "@kardua/passform";
import { utanLast, type Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { Pris } from "@/komponenter/Pris";
import { Skobild } from "@/komponenter/Skobild";
import { ViewTransition } from "react";
import { Link } from "@/i18n/navigation";
import { klass } from "@/lib/form";
import type { Kortsko } from "@/lib/kort";
import { useFotpass, useVems } from "@/lib/kund";
import { basta, harMatt, slutsaldFor } from "@/lib/passa";
import { fokusFor } from "@/lib/fokus";
import css from "./Skokort.module.css";

interface Props {
  sko: Kortsko;
  stor?: boolean;
  forst?: boolean;
  /** Ett brett foto i en hög ruta beskärs, och då räknas fotots bredd, inte rutans. */
  sizes?: string;
  className?: string;
  /** Någon annans fötter, ur en önskelista. Då öppnas skon i storleken som sitter på dem. */
  andras?: Fotpar | null;
  /** Storleken kunden har filtrerat på. Den är vald när skon öppnas. */
  storlek?: number | null;
}

/** Kortet visar bild, namn, pris och hur den bästa storleken sitter. Den som inte har mätt fötterna ser vad det är för sko. */
export function Skokort({ sko, stor = false, forst = false, sizes = "(min-width: 1100px) 25vw, 50vw", className, andras, storlek }: Props) {
  const t = useTranslations("passning");
  const sprak = useLocale() as "sv" | "en";
  const pass = useFotpass();
  const vems = useVems();
  const egna = vems === "Du" || vems === "You";
  const par = andras ?? pass?.par ?? null;
  const b = par ? basta(sko as Sko, par) : null;
  const eu = (n: number) => String(n).replace(".", sprak === "sv" ? "," : ".");
  const slut = par && slutsaldFor(sko as Sko, par);
  const dom = !par ? null : !harMatt(sko as Sko) ? t("saknas") : slut ? t("sitterSlut", { storlek: eu(slut.eu) }) : b ? t(b.passning, { storlek: eu(b.storlek.eu) }) : t(andras || !egna ? "ingenSitterAndra" : "ingenSitter");
  const med = andras && b ? { storlek: b.storlek.eu, onskad: 1 } : storlek && sko.storlekar.some((s) => s.eu === storlek && s.iLager) ? { storlek } : null;
  return (
    <article className={klass(css.kort, stor && css.stor, className)}>
      <Link href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle }, ...(med && { query: med }) }}>
        <span className={css.bild}>
          <ViewTransition name={`sko-${sko.handle}`} share="sko" default="none">
            <Skobild bilder={sko.bilder} bild={stor ? "par" : "kort"} ruta={stor ? 0.8 : undefined} alt={sko.alt[sprak]} sizes={sizes} quality={86} preload={forst} style={stor ? { objectPosition: fokusFor(sko as Sko) } : undefined} />
          </ViewTransition>
        </span>
        <span className={css.rad}>
          <span className={klass("stark", css.namn)}>{sko.namn}</span>
          <span className={css.pris}><Pris sko={sko} /></span>
        </span>
        <span className={klass(css.dom, b?.passning === "sitter" && css.sitter)}>{dom ?? utanLast(sko.rubrik[sprak])}</span>
      </Link>
    </article>
  );
}
