import type { Sko, Vitbild } from "@kardua/shopify";
import type { ImageProps } from "next/image";
import { klass } from "@/lib/form";
import { fokusera, ryms, skalaSizes, stallVit, type Plats } from "@/lib/vitbild";
import { Foto } from "./Foto";
import css from "./Skobild.module.css";

interface Props extends Omit<ImageProps, "src" | "sizes"> {
  bilder: Pick<Sko["bilder"], "kort" | "vitt" | "par" | "motiv">;
  sizes: string;
  /** Vilket foto: skon ensam, eller paret i sin miljö. */
  bild?: "kort" | "par";
  /** Rutans bredd delat med höjden. */
  ruta?: number;
  plats?: Plats;
}

/** Skons foto i en ruta. Ett miljöfoto fyller rutan. En produktbild på vit botten visas hel, lika stor för alla skor, mot rutans egen yta. */
export function Skobild({ bilder, bild = "kort", style, ...resten }: Props) {
  const ruta = resten.ruta ?? 10 / 11;
  /* Får inte skon plats när miljöfotot beskärs visas skon ensam i stället. */
  const vilken = bild === "par" && bilder.motiv && !(bilder.motiv.par && ryms(bilder.motiv.par, ruta) > 0.8) ? "kort" : bild;
  const motiv = bilder.motiv?.[vilken];
  return <Vitfoto src={bilder[vilken]} vitt={vilken === "kort" || bilder.par === bilder.kort ? bilder.vitt : undefined} style={motiv ? { ...style, objectPosition: fokusera(motiv, ruta) } : style} {...resten} />;
}

export function Vitfoto({ vitt, ruta = 10 / 11, plats, sizes, style, className, ...resten }: Omit<Props, "bilder" | "bild"> & { src: string; vitt: Vitbild | undefined }) {
  if (!vitt) return <Foto {...resten} fill sizes={sizes} className={className} style={style} />;
  const v = stallVit(vitt, ruta, plats);
  return <span className={css.ruta}><Foto {...resten} fill sizes={skalaSizes(sizes, v.skala)} className={klass(css.vit, className)} style={v.style} /></span>;
}

/** Skon i dagsljus från sidan. Riktiga skor har oftast bara leverantörens foto, och då ställs det rätt i rutan. */
export const Dagbild = ({ bilder, ...resten }: Omit<Props, "bilder" | "bild"> & { bilder: Props["bilder"] & Pick<Sko["bilder"], "dag"> }) =>
  bilder.dag === bilder.kort ? <Skobild bilder={bilder} {...resten} /> : <Vitfoto src={bilder.dag} vitt={undefined} {...resten} />;
