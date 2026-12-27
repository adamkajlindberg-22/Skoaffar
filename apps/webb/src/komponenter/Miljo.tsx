import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { klass } from "@/lib/form";
import { miljoer, type Miljobild, type Miljonamn } from "@/lib/miljoer";
import { Konstbild } from "./Konstbild";
import css from "./Miljo.module.css";
import { Slinga } from "./Slinga";

interface Props {
  bild: Miljonamn;
  /** Hela skärmen, eller en låg inledning ovanför en lista. */
  hel?: boolean;
  /** Bryter rubriken tidigt, så att den går fri från det som står i fotot. */
  smal?: boolean;
  /** Texten överst i fotot i stället för nederst. */
  uppe?: boolean;
  className?: string;
  children: ReactNode;
}

/** En fotograferad miljö från kant till kant, med texten på den lugna delen av bilden. */
export function Miljo({ bild, hel = false, smal = false, uppe = false, className, children }: Props) {
  const { ljus, fokus: [x, y], mobil, film, fil = bild, engang }: Miljobild = miljoer[bild];
  const src = `/bilder/${fil}.webp`;
  const still = mobil
    ? <Konstbild forst bred={{ src, b: 3840, h: 2160 }} hog={{ src: `/bilder/${fil}-mobil.webp`, b: 2160, h: 3840 }} alt="" sizes="max(100vw, 120vh)" hogSizes="100vw" />
    : <Image src={src} alt="" fill priority sizes="max(100vw, 120vh)" quality={86} />;
  return (
    <section className={klass(css.miljo, hel && css.hel, smal && css.smal, uppe && css.uppe, className)} data-miljo={ljus} style={{ "--fokus": `${x}% ${y}%` } as CSSProperties}>
      <div className={css.bild}>{film ? <Slinga namn={film} mobil={mobil} engang={engang} bild={still} /> : still}</div>
      <div className={css.text}><div className="innehall">{children}</div></div>
    </section>
  );
}
