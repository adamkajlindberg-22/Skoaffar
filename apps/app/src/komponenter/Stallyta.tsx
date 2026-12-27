import { rorelse } from "@kardua/design";
import type { Sko } from "@kardua/shopify";
import type { Ref } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type ViewInstance } from "react-native";
import { GestureDetector, usePanGesture, usePinchGesture, useRotationGesture, useSimultaneousGestures, useTapGesture } from "react-native-gesture-handler";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { mellan, MINST, STORST, type Skolage } from "@/lib/stall";
import { t } from "@/lib/texter";

const STEG = 0.06;
const kurva = Easing.bezier(...rorelse.kurva);

/** Var skon står. Ligger på gränssnittstråden, så att den följer fingrarna. Knapparna och fingrarna ändrar samma värden. */
export function useSkolage(start: Skolage) {
  const lugnt = useReducedMotion();
  const x = useSharedValue(start.x);
  const y = useSharedValue(start.y);
  const storlek = useSharedValue(start.storlek);
  const vrid = useSharedValue(start.vrid);
  const at = useSharedValue(1);
  const till = (v: number) => (lugnt ? v : withTiming(v, { duration: 160, easing: kurva }));
  return {
    x, y, storlek, vrid, at,
    /** Nytt foto eller ny plats: skon står på sin startplats direkt, för bilden byts i samma stund. */
    borja(l: Skolage) { x.set(l.x); y.set(l.y); storlek.set(l.storlek); vrid.set(l.vrid); at.set(1); },
    tillbaka(l: Skolage) { x.set(till(l.x)); y.set(till(l.y)); storlek.set(till(l.storlek)); vrid.set(till(l.vrid)); at.set(1); },
    flytta(dx: number, dy: number) { x.set(till(mellan(x.get() + dx, 0, 1))); y.set(till(mellan(y.get() + dy, 0, 1))); },
    vaxla(ganger: number) { storlek.set(till(mellan(storlek.get() * ganger, MINST, STORST))); },
    vrida(grader: number) { vrid.set(till(vrid.get() + (grader * Math.PI) / 180)); },
    vand() { at.set(-at.get()); },
  };
}
export type Lagen = ReturnType<typeof useSkolage>;

interface Props {
  bakgrund: ImageSourcePropType;
  sko: Sko;
  skobild: ImageSourcePropType;
  bredd: number;
  hojd: number;
  lage: Lagen;
  ref?: Ref<ViewInstance>;
}

/** Fotot med skon i. Dra var som helst i bilden, så att fingret inte skymmer skon. Ett tryck ställer den där. */
export function Stallyta({ bakgrund, sko, skobild, bredd, hojd, lage, ref }: Props) {
  const lugnt = useReducedMotion();
  const { x, y, storlek, vrid, at } = lage;

  const drag = usePanGesture({
    minDistance: 4,
    // @ts-expect-error biblioteket läser touchAction men har glömt den i typen
    touchAction: "none",
    onUpdate: (e) => {
      "worklet";
      x.set(x.get() + e.changeX / bredd);
      y.set(y.get() + e.changeY / hojd);
    },
    /* Skon får dras utanför bilden men kommer tillbaka så långt att den går att ta tag i igen. */
    onFinalize: () => {
      "worklet";
      const [mx, my] = [mellan(x.get(), 0, 1), mellan(y.get(), 0, 1)];
      const fjader = { duration: 400, dampingRatio: 0.8 };
      if (mx !== x.get()) x.set(lugnt ? mx : withSpring(mx, fjader));
      if (my !== y.get()) y.set(lugnt ? my : withSpring(my, fjader));
    },
  });
  const nyp = usePinchGesture({
    onUpdate: (e) => {
      "worklet";
      storlek.set(mellan(storlek.get() * e.scaleChange, MINST, STORST));
    },
  });
  const vridning = useRotationGesture({
    onUpdate: (e) => {
      "worklet";
      vrid.set(vrid.get() + e.rotationChange);
    },
  });
  const tryck = useTapGesture({
    maxDuration: 250,
    onDeactivate: (e) => {
      "worklet";
      x.set(lugnt ? e.x / bredd : withTiming(e.x / bredd, { duration: 200, easing: kurva }));
      y.set(lugnt ? e.y / hojd : withTiming(e.y / hojd, { duration: 200, easing: kurva }));
    },
  });
  const fingrar = useSimultaneousGestures(drag, nyp, vridning, tryck);

  /* Skon ritas lika bred som bilden och förminskas, så att den är skarp även när den är stor. */
  const h = bredd * 0.68;
  const stod = useAnimatedStyle(() => ({
    transform: [{ translateX: (x.get() - 0.5) * bredd }, { translateY: y.get() * hojd - h / 2 }, { rotate: `${vrid.get()}rad` }, { scale: storlek.get() }, { scaleX: at.get() }],
  }));

  const handlingar: [string, string, () => void][] = [
    ["vanster", t("app.stall.vanster"), () => lage.flytta(-STEG, 0)],
    ["hoger", t("app.stall.hoger"), () => lage.flytta(STEG, 0)],
    ["upp", t("app.stall.upp"), () => lage.flytta(0, -STEG)],
    ["ner", t("app.stall.ner"), () => lage.flytta(0, STEG)],
  ];

  return (
    <GestureDetector gesture={fingrar}>
      <View
        ref={ref}
        collapsable={false}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t("app.stall.yta", { sko: sko.namn })}
        accessibilityActions={handlingar.map(([name, label]) => ({ name, label }))}
        onAccessibilityAction={(e) => handlingar.find(([n]) => n === e.nativeEvent.actionName)?.[2]()}
        style={[stil.yta, { width: bredd, height: hojd }]}
      >
        {/* React Natives egen bild, inte expo-image: den går alltid att fota av när bilden ska delas. */}
        <Image source={bakgrund} style={{ width: bredd, height: hojd }} resizeMode="cover" accessible={false} />
        <Animated.View style={[stil.sko, stod]} pointerEvents="none">
          <Image source={skobild} style={{ width: bredd, height: h }} resizeMode="contain" accessible={false} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const stil = StyleSheet.create({
  yta: { overflow: "hidden" },
  sko: { position: "absolute", left: 0, top: 0 },
});
