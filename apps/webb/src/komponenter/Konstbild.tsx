import { getImageProps } from "next/image";
import { preload } from "react-dom";
import { ton } from "@/lib/ton";

interface Bild { src: string; b: number; h: number }
interface Props {
  bred: Bild;
  hog: Bild;
  alt: string;
  sizes?: string;
  forst?: boolean;
  className?: string;
  hogSizes?: string;
  /** Det höga utsnittet bara på telefon. Plattan behöver mer av bredden. */
  telefon?: boolean;
  /** Bilden är hämtad. */
  klar?: () => void;
}

/** Stående skärm får det höga utsnittet, liggande det breda. Gäller telefon, platta och dator lika. */
const STAENDE = ["(max-aspect-ratio: 1/1)", "(min-aspect-ratio: 1001/1000)"] as const;
const TELEFON = ["(max-aspect-ratio: 1/1) and (max-width: 640px)", "(min-aspect-ratio: 1001/1000), (min-width: 640.02px)"] as const;

/** En bild med eget utsnitt för stående skärm. Hämtas i AVIF eller WebP i rätt storlek för skärmen. */
export function Konstbild({ bred, hog, alt, sizes = "100vw", forst = false, className, hogSizes = sizes, telefon = false, klar }: Props) {
  const [media, annars] = telefon ? TELEFON : STAENDE;
  const gemensamt = { alt, quality: 86 };
  const { props: { srcSet: bredSet } } = getImageProps({ ...gemensamt, sizes, src: bred.src, width: bred.b, height: bred.h });
  const { props: { srcSet: hogSet, ...rest } } = getImageProps({ ...gemensamt, sizes: hogSizes, src: hog.src, width: hog.b, height: hog.h });
  if (forst) {
    preload(bred.src, { as: "image", imageSrcSet: bredSet, imageSizes: sizes, fetchPriority: "high", media: annars } as Parameters<typeof preload>[1]);
    preload(hog.src, { as: "image", imageSrcSet: hogSet, imageSizes: hogSizes, fetchPriority: "high", media } as Parameters<typeof preload>[1]);
  }
  return (
    <picture>
      <source media={annars} srcSet={bredSet} sizes={sizes} width={bred.b} height={bred.h} />
      <source srcSet={hogSet} sizes={hogSizes} width={hog.b} height={hog.h} />
      <img {...rest} style={{ ...rest.style, ...ton(bred.src) }} className={className} alt={alt} loading={forst ? "eager" : "lazy"} fetchPriority={forst ? "high" : undefined} decoding={forst ? "sync" : "async"} draggable={false} {...(klar && { onLoad: klar })} />
    </picture>
  );
}
