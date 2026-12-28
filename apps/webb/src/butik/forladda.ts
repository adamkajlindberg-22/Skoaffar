import { getImageProps } from "next/image";

/** Hur bred bilden är på produktsidan: hela ytan, och genom luppen. */
export const bildmatt = { yta: "(min-width: 900px) 58vw, 100vw", lupp: "(min-width: 900px) 140vw, 240vw" };

const hamtade = new Set<string>();
/** Hämtar en bild i förväg, när musen eller fingret är på väg till knappen. Samma storlek som sidan sedan väljer. */
export function forladda(src: string, matt: keyof typeof bildmatt) {
  if (hamtade.has(matt + src)) return;
  hamtade.add(matt + src);
  const { props } = getImageProps({ src, alt: "", fill: true, sizes: bildmatt[matt], quality: 86 });
  const bild = document.createElement("img");
  if (props.sizes) bild.sizes = props.sizes;
  if (props.srcSet) bild.srcset = props.srcSet;
  bild.src = props.src;
}
