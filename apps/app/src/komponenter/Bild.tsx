import { Image, type ImageProps } from "expo-image";

/* Uppackade bilder ligger kvar i minnet, så att ingen ruta är tom när man kommer tillbaka. Inbyggda bilder behöver ingen kopia på disken. */
export const minne = (source: ImageProps["source"]) => (typeof source === "number" ? "memory" : "memory-disk");

/** Alla bilder utom de som ska fotas av i Studion. */
export function Bild({ contentFit = "cover", ...rest }: Omit<ImageProps, "ref">) {
  return <Image cachePolicy={minne(rest.source)} contentFit={contentFit} {...rest} />;
}
