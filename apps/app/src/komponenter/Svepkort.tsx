import { farger, rorelse } from "@kardua/design";
import type { Sko } from "@kardua/shopify";
import { Image } from "expo-image";
import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { bild } from "@/lib/bilder";
import { visaPris } from "@/lib/form";
import { sveptAt } from "@/lib/smak";
import { sprak, t } from "@/lib/texter";
import { Text } from "./Text";

interface Props {
  sko: Sko;
  /** Kopians bredd. */
  sida: number;
  /** Hela skärmens bredd, så långt måste kortet flyga. */
  bredd: number;
  lage: "nu" | "under" | "borta";
  /** Svaret när kortet är borta. Åt det hållet flyger det, och därifrån kommer det tillbaka om man ångrar. */
  ja: boolean;
  svara: (ja: boolean) => void;
}

const KANT = 10;
const kurva = Easing.bezier(...rorelse.kurva);
const fjader = { duration: 400, dampingRatio: 0.8 } as const;

/** En papperskopia på gatan. Den följer fingret, och ett drag eller en knyck åt sidan är ett svar. */
export function Svepkort({ sko, sida, bredd, lage, ja, svara }: Props) {
  const lugnt = useReducedMotion();
  const ute = bredd * 1.3;
  const mal = lage === "borta" ? (ja ? ute : -ute) : 0;
  const x = useSharedValue(mal);
  const y = useSharedValue(0);
  const kastat = useRef(false);

  useEffect(() => {
    /* Fingret har redan satt fart på kortet. En ny rörelse härifrån skulle ta bort farten. */
    if (kastat.current) { kastat.current = false; return; }
    x.set(lugnt ? mal : withTiming(mal, { duration: 320, easing: kurva }));
    y.set(0);
  }, [mal, lugnt, x, y]);

  const kasta = (at: boolean) => { kastat.current = true; svara(at); };
  const drag = usePanGesture({
    enabled: lage === "nu",
    activeOffsetX: [-8, 8],
    failOffsetY: [-16, 16],
    // @ts-expect-error biblioteket läser touchAction men har glömt den i typen
    touchAction: "pan-y",
    onUpdate: (e) => {
      "worklet";
      x.set(e.translationX);
      y.set(e.translationY * 0.35);
    },
    onDeactivate: (e) => {
      "worklet";
      const at = sveptAt(e.translationX, e.velocityX, sida);
      if (at === null) {
        x.set(lugnt ? 0 : withSpring(0, { ...fjader, velocity: e.velocityX }));
        y.set(lugnt ? 0 : withSpring(0, fjader));
        return;
      }
      const dit = at ? ute : -ute;
      x.set(lugnt ? dit : withSpring(dit, { duration: 400, dampingRatio: 1, velocity: e.velocityX, overshootClamping: true }));
      scheduleOnRN(kasta, at);
    },
  });

  const flytt = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { rotate: `${x.get() / 26}deg` }] }));
  /* Lappen är helt synlig precis när draget räcker till ett svar. */
  const jaLapp = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [0, sida * 0.28], [0, 1], "clamp") }));
  const nejLapp = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [-sida * 0.28, 0], [1, 0], "clamp") }));
  const nu = lage === "nu";

  return (
    <Animated.View
      pointerEvents={nu ? "auto" : "none"}
      accessibilityElementsHidden={!nu}
      importantForAccessibility={nu ? "auto" : "no-hide-descendants"}
      aria-hidden={!nu}
      style={[!nu && stil.ovanpa, { zIndex: lage === "borta" ? 3 : nu ? 2 : 1, transform: [{ rotate: lage === "under" ? "2.4deg" : "-1.2deg" }], transitionProperty: "transform", transitionDuration: lugnt ? 0 : 200 }]}
    >
      <GestureDetector gesture={drag}>
        <Animated.View collapsable={false} style={[stil.kopia, { width: sida }, flytt]}>
          <View
            accessible={nu}
            accessibilityLabel={`${sko.namn}. ${visaPris(sko.pris)}. ${sko.alt[sprak]}`}
            accessibilityActions={[{ name: "ja", label: t("svep.gilla") }, { name: "nej", label: t("svep.nasta") }]}
            onAccessibilityAction={(e) => svara(e.nativeEvent.actionName === "ja")}
          >
            <Image source={bild(sko.bilder.kort)} style={{ width: sida - KANT * 2, height: sida - KANT * 2 }} contentFit="cover" accessible={false} draggable={false} />
            <View style={stil.text}>
              <Text sort="stark" style={stil.black}>{sko.namn}</Text>
              <Text style={stil.black}>{visaPris(sko.pris)}</Text>
            </View>
          </View>
          <Animated.View style={[stil.lapp, stil.ja, jaLapp]} aria-hidden importantForAccessibility="no-hide-descendants"><Text sort="knapp" style={stil.vit}>{t("svep.gilla")}</Text></Animated.View>
          <Animated.View style={[stil.lapp, stil.nej, nejLapp]} aria-hidden importantForAccessibility="no-hide-descendants"><Text sort="knapp" style={stil.vit}>{t("svep.nasta")}</Text></Animated.View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const stil = StyleSheet.create({
  ovanpa: { position: "absolute", left: 0, top: 0 },
  kopia: { padding: KANT, backgroundColor: farger.kalk },
  text: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 10, paddingTop: KANT, paddingHorizontal: 2 },
  black: { color: farger.natt },
  lapp: { position: "absolute", top: KANT * 2, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 6 },
  ja: { left: KANT * 2, backgroundColor: farger.patio },
  nej: { right: KANT * 2, backgroundColor: farger.natt },
  vit: { color: farger.vit },
});
