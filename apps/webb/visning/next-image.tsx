import type { CSSProperties, ImgHTMLAttributes } from "react";

interface Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> { src: string; alt: string; fill?: boolean; quality?: number; priority?: boolean; preload?: boolean }

const fyll: CSSProperties = { position: "absolute", height: "100%", width: "100%", inset: 0, color: "transparent" };

/** Samma som next/image, fast storlekarna är färdigräknade. Adressen ligger sist, så att webbläsaren väljer storlek innan den hämtar. */
export function getImageProps({ src: vag, alt, fill, quality: _, priority, preload, style, sizes, loading, ...rest }: Props) {
  /* En hylla som flyttats hit från sajten har adresser från roten. Här ligger bilderna bredvid sidan. */
  const src = vag.startsWith("/") ? vag.slice(1) : vag;
  const mindre = __BILDER__[src]?.slice(0, -1) ?? [];
  const fil = (b: number) => src.replace(/\.webp$/, `-${b}.webp`);
  return {
    props: {
      ...rest,
      alt,
      loading: loading ?? (priority || preload ? "eager" as const : "lazy" as const),
      fetchPriority: priority ? "high" as const : undefined,
      decoding: "async" as const,
      style: fill ? { ...fyll, ...style } : style,
      sizes,
      srcSet: mindre.length ? [...mindre.map((b) => `${fil(b)} ${b}w`), `${src} ${__BILDER__[src]!.at(-1)}w`].join(", ") : undefined,
      src: mindre.length ? fil(mindre[Math.min(1, mindre.length - 1)]!) : src,
    },
  };
}

export default function Image(props: Props) {
  return <img {...getImageProps(props).props} />;
}
