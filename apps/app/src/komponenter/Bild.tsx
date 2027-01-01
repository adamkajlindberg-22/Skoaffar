import { Image, type ImageProps } from "expo-image";
import { createContext, use } from "react";
import { Image as Enkelbild, type ImageSourcePropType, type ImageStyle, type StyleProp } from "react-native";

/* Uppackade bilder ligger kvar i minnet, så att ingen ruta är tom när man kommer tillbaka. Inbyggda bilder behöver ingen kopia på disken. */
export const minne = (source: ImageProps["source"]) => (typeof source === "number" ? "memory" : "memory-disk");

/** Sant på en yta som ska sparas som bild. Android kan inte fota av bilder som ligger i grafikkortet, så där ritas de på det enkla sättet. */
export const Avfotas = createContext(false);

/** Alla bilder utom de som ska fotas av i Studion. */
export function Bild({ contentFit = "cover", ...rest }: Omit<ImageProps, "ref">) {
  const enkel = use(Avfotas) && process.env.EXPO_OS === "android";
  if (enkel) return <Enkelbild source={rest.source as ImageSourcePropType} resizeMode={contentFit === "contain" ? "contain" : "cover"} fadeDuration={0} style={rest.style as StyleProp<ImageStyle>} accessible={rest.accessible} accessibilityLabel={rest.accessibilityLabel} onError={rest.onError as (() => void) | undefined} />;
  return <Image cachePolicy={minne(rest.source)} contentFit={contentFit} {...rest} />;
}
