import { getImageProps } from "next/image";
import { preload } from "react-dom";

interface Bild { src: string; b: number; h: number }
interface Props {
  bred: Bild;
  hog: Bild;
  alt: string;
  sizes?: string;
  forst?: boolean;
  className?: string;
  hogSizes?: string;
}

/** Stående skärm får det höga utsnittet, liggande det breda. Gäller telefon, platta och dator lika. */
const LIGGANDE = "(min-aspect-ratio: 1001/1000)";
const STAENDE = "(max-aspect-ratio: 1/1)";

/** En bild med eget utsnitt för stående skärm. Hämtas i AVIF eller WebP i rätt storlek för skärmen. */
export function Konstbild({ bred, hog, alt, sizes = "100vw", forst = false, className, hogSizes = sizes }: Props) {
  const gemensamt = { alt, quality: 86 };
  const { props: { srcSet: bredSet } } = getImageProps({ ...gemensamt, sizes, src: bred.src, width: bred.b, height: bred.h });
  const { props: { srcSet: hogSet, ...rest } } = getImageProps({ ...gemensamt, sizes: hogSizes, src: hog.src, width: hog.b, height: hog.h });
  if (forst) {
    preload(bred.src, { as: "image", imageSrcSet: bredSet, imageSizes: sizes, fetchPriority: "high", media: LIGGANDE } as Parameters<typeof preload>[1]);
    preload(hog.src, { as: "image", imageSrcSet: hogSet, imageSizes: hogSizes, fetchPriority: "high", media: STAENDE } as Parameters<typeof preload>[1]);
  }
  return (
    <picture>
      <source media={LIGGANDE} srcSet={bredSet} sizes={sizes} width={bred.b} height={bred.h} />
      <source srcSet={hogSet} sizes={hogSizes} width={hog.b} height={hog.h} />
      <img {...rest} className={className} alt={alt} loading={forst ? "eager" : "lazy"} fetchPriority={forst ? "high" : undefined} decoding={forst ? "sync" : "async"} draggable={false} />
    </picture>
  );
}
