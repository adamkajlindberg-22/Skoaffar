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
  /** Texten på det blå blocket i fotot, i ljust. */
  block?: boolean;
  /** Hämtar fotot före allt annat. Av på 404-sidan, som Next.js skickar med varje sida. */
  forst?: boolean;
  className?: string;
  children: ReactNode;
}

/** En fotograferad miljö från kant till kant, med texten på den lugna delen av bilden. */
export function Miljo({ bild, hel = false, smal = false, uppe = false, block = false, forst = true, className, children }: Props) {
  const { ljus, fokus: [x, y], mobil, film, fil = bild, engang }: Miljobild = miljoer[bild];
  const src = `/bilder/${fil}.webp`;
  const hog = mobil ? { src: `/bilder/${fil}-mobil.webp`, b: 2160, h: 3840 } : { src: `/bilder/${fil}-telefon.webp`, b: 2160, h: 2160 };
  const still = <Konstbild forst={forst} telefon={!mobil} bred={{ src, b: 5120, h: 2880 }} hog={hog} alt="" sizes="max(100vw, 120vh)" hogSizes={mobil ? "100vw" : hel ? "max(100vw, 66vh)" : "max(100vw, 58vh)"} />;
  return (
    <section className={klass(css.miljo, hel && css.hel, smal && css.smal, uppe && css.uppe, block && css.block, className)} data-miljo={ljus} style={{ "--fokus": `${x}% ${y}%` } as CSSProperties}>
      <div className={css.bild} key={bild}>{film ? <Slinga namn={film} mobil={mobil} engang={engang} bild={still} /> : still}</div>
      <div className={css.text}><div className="innehall">{children}</div></div>
    </section>
  );
}
