import Image from "next/image";
import css from "./Tyg.module.css";

/* Sicksackkanten som en tygsax ger, i procent av provet. */
const [B, H] = [16, 11];
const tand = (antal: number) => Array.from({ length: antal * 2 }, (_, i) => [(i / (antal * 2)) * 100, i % 2 ? 0 : 1] as const);
const kant = [
  ...tand(B).map(([p, d]) => [p, d * 4.5]),
  ...tand(H).map(([p, d]) => [100 - d * 3, p]),
  ...tand(B).map(([p, d]) => [100 - p, 100 - d * 4.5]),
  ...tand(H).map(([p, d]) => [d * 3, 100 - p]),
].map(([x, y]) => `${x!.toFixed(1)}% ${y!.toFixed(1)}%`).join(",");

/** Ett tygprov. Väven är densamma, färgen läggs på med multiply som på byxorna i fotot. */
export const Tyg = ({ ton }: { ton: string }) => (
  <span className={css.tyg} style={{ background: ton, clipPath: `polygon(${kant})` }}><Image src="/bilder/tyg.webp" alt="" fill sizes="(min-width: 640px) 220px, 112px" quality={86} /></span>
);
