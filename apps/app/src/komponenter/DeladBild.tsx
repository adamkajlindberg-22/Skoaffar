import { rorelse } from "@kardua/design";
import { Image, type ImageProps } from "expo-image";
import Animated, { SharedTransition } from "react-native-reanimated";
import { kurva } from "@/lib/rorelse";
import { minne } from "./Bild";

const Bild = Animated.createAnimatedComponent(Image);
const overgang = SharedTransition.duration(rorelse.delad).easing(kurva);

/** Samma sko i listan och på skons sida. Bilden följer med över i stället för att bytas. */
export function DeladBild({ handle, ...rest }: Omit<ImageProps, "ref"> & { handle: string }) {
  return <Bild cachePolicy={minne(rest.source)} {...rest} contentFit={rest.contentFit ?? "cover"} sharedTransitionTag={`sko-${handle}`} sharedTransitionStyle={overgang} />;
}
