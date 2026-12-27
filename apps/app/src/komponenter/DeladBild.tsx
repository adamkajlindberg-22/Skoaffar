import { rorelse } from "@kardua/design";
import { Image, type ImageProps } from "expo-image";
import Animated, { Easing, SharedTransition } from "react-native-reanimated";

const Bild = Animated.createAnimatedComponent(Image);
const overgang = SharedTransition.duration(rorelse.delad).easing(Easing.bezier(...rorelse.kurva));

/** Samma sko i listan och på skons sida. Bilden följer med över i stället för att bytas. */
export function DeladBild({ handle, ...rest }: Omit<ImageProps, "ref"> & { handle: string }) {
  return <Bild {...rest} contentFit={rest.contentFit ?? "cover"} sharedTransitionTag={`sko-${handle}`} sharedTransitionStyle={overgang} />;
}
