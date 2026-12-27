import { rorelse } from "@kardua/design";
import { useState, type Ref } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewInstance, type ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

const Yta = Animated.createAnimatedComponent(Pressable);

interface Props extends Omit<PressableProps, "style"> {
  style?: StyleProp<ViewStyle>;
  /** Hur mycket ytan ger efter. Stora bilder ger efter mindre än knappar. */
  ner?: number;
  ref?: Ref<ViewInstance>;
}

/** Allt som går att trycka på. Svarar när fingret går ner och gör sitt när det lyfts. */
export function Tryck({ style, ner = 0.97, onPressIn, onPressOut, ...rest }: Props) {
  const [nere, sattNere] = useState(false);
  const lugnt = useReducedMotion();
  return (
    <Yta
      accessibilityRole="button"
      pressRetentionOffset={16}
      {...rest}
      onPressIn={(e) => { sattNere(true); onPressIn?.(e); }}
      onPressOut={(e) => { sattNere(false); onPressOut?.(e); }}
      style={[style, { transform: [{ scale: nere && !lugnt ? ner : 1 }], opacity: nere && lugnt ? 0.7 : 1, transitionProperty: ["transform", "opacity"], transitionDuration: rorelse.knapp, transitionTimingFunction: "ease-out" }]}
    />
  );
}
