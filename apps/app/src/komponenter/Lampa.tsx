import { farger, rorelse } from "@kardua/design";
import { useEffect, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { iFoten, type Fotkant } from "@/lib/foten";
import { kannLampa } from "@/lib/kann";
import { kurva } from "@/lib/rorelse";
import { Bild } from "./Bild";

interface Props {
  bredd: number;
  hojd: number;
  dag: ReactNode;
  rontgen: number | object;
  /** Hela skon genomlyst. */
  hel: boolean;
  /** Var lampan vilar, i procent av ytan. */
  vila: { x: number; y: number };
  granser: { x: readonly [number, number]; y: readonly [number, number] };
  /** Lampans diameter som andel av ytans bredd. */
  storlek?: number;
  /** Var foten finns i röntgenbilden. Telefonen känns när lampan går in i den. */
  fot: Fotkant;
  altRontgen: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

const glid = Easing.inOut(Easing.cubic);
const RINGBREDD = 3;

function klam(v: number, a: number, b: number) {
  "worklet";
  return Math.min(b, Math.max(a, v));
}

/* Webbläsaren spärrar all rullning över lampan om man inte ber den låta bli. Telefonerna bryr sig inte om värdet. */
const RULLNING = "pan-y";

/**
 * Lampan över skon. Allt sker på gränssnittstråden, så den följer fingret även när resten av appen arbetar.
 * Den runda gluggen flyttas åt ett håll och röntgenbilden inuti lika långt åt det andra, så bilden ligger stilla.
 * När hela skon lyses upp växer gluggen, och bilden inuti krymper lika mycket.
 */
export function Lampa({ bredd, hojd, dag, rontgen, hel, vila, granser, storlek = 0.36, fot, altRontgen, style, children }: Props) {
  const lugnt = useReducedMotion();
  const D = bredd * storlek;
  const FULL = 2 * Math.hypot(bredd, hojd);
  const vx = (vila.x / 100) * bredd;
  const vy = (vila.y / 100) * hojd;
  const [x0, x1] = [(granser.x[0] / 100) * bredd, (granser.x[1] / 100) * bredd];
  const [y0, y1] = [(granser.y[0] / 100) * hojd, (granser.y[1] / 100) * hojd];

  const mx = useSharedValue(vx);
  const my = useSharedValue(vy);
  /* Avståndet mellan lampan och fingret när man tar tag. Det krymper till noll, så att lampan glider dit i stället för att hoppa. */
  const ox = useSharedValue(0);
  const oy = useSharedValue(0);
  const helt = useSharedValue(hel ? 1 : 0);
  const haller = useSharedValue(false);

  useEffect(() => {
    helt.set(withTiming(hel ? 1 : 0, { duration: lugnt ? 0 : rorelse.rontgen, easing: kurva }));
  }, [hel, lugnt, helt]);

  /* En gång glider lampan från hälen till tån, så att man förstår att den går att dra. */
  useEffect(() => {
    if (lugnt) return;
    mx.set(withDelay(700, withSequence(withTiming(x0, { duration: 600, easing: glid }), withTiming(x1, { duration: 1700, easing: glid }), withTiming(vx, { duration: 1100, easing: glid }))));
    return () => cancelAnimation(mx);
  }, [lugnt, mx, x0, x1, vx]);

  /* Lampan ligger ovanför fingret, annars skymmer handen det man lyser på. */
  const lyft = D * 0.62;
  const till = (x: number, y: number) => {
    "worklet";
    mx.set(klam(x, x0, x1));
    my.set(klam(y - lyft, y0, y1));
  };
  const ta = (x: number, y: number) => {
    "worklet";
    const fran = { x: mx.get() + ox.get(), y: my.get() + oy.get() };
    cancelAnimation(mx);
    till(x, y);
    ox.set(fran.x - klam(x, x0, x1));
    oy.set(fran.y - klam(y - lyft, y0, y1));
    ox.set(withTiming(0, { duration: 160, easing: kurva }));
    oy.set(withTiming(0, { duration: 160, easing: kurva }));
  };

  const paslagen = !hel && !lugnt;
  const drag = usePanGesture({
    enabled: paslagen,
    /* Sidan ska gå att rulla när fingret råkar börja på bilden. Lampan tar över först när man drar åt sidan. */
    activeOffsetX: [-8, 8],
    failOffsetY: [-14, 14],
    // @ts-expect-error biblioteket läser touchAction men har glömt den i typen
    touchAction: RULLNING,
    onActivate: (e) => {
      "worklet";
      haller.set(true);
      ta(e.x, e.y);
    },
    onUpdate: (e) => {
      "worklet";
      till(e.x, e.y);
    },
    onFinalize: () => {
      "worklet";
      haller.set(false);
    },
  });
  const tryck = useTapGesture({
    enabled: paslagen,
    // @ts-expect-error biblioteket läser touchAction men har glömt den i typen
    touchAction: RULLNING,
    onActivate: (e) => {
      "worklet";
      ta(e.x, e.y + lyft);
    },
  });
  const gester = useSimultaneousGestures(drag, tryck);

  useAnimatedReaction(
    () => iFoten((mx.get() / bredd) * 100, (my.get() / hojd) * 100, fot),
    (inne, forut) => {
      if (inne && forut === false && haller.get()) scheduleOnRN(kannLampa);
    },
  );

  /* Bara förflyttning och skala, aldrig bredd och höjd. Då räknas ingen layout om medan lampan rör sig eller växer. */
  const s = useDerivedValue(() => 1 + (FULL / D - 1) * helt.get());
  const glugg = useAnimatedStyle(() => ({ transform: [{ translateX: mx.get() + ox.get() - D / 2 }, { translateY: my.get() + oy.get() - D / 2 }, { scale: s.get() }] }));
  const motvikt = useAnimatedStyle(() => ({ transform: [{ translateX: D / 2 - (mx.get() + ox.get()) / s.get() }, { translateY: D / 2 - (my.get() + oy.get()) / s.get() }, { scale: 1 / s.get() }] }));
  const ring = useAnimatedStyle(() => ({
    opacity: 1 - helt.get(),
    transform: [{ translateX: mx.get() + ox.get() - D / 2 - RINGBREDD }, { translateY: my.get() + oy.get() - D / 2 - RINGBREDD }],
  }));

  return (
    <GestureDetector gesture={gester}>
      <View style={[{ width: bredd, height: hojd, overflow: "hidden" }, style]} collapsable={false}>
        <View style={StyleSheet.absoluteFill}>{dag}</View>
        {lugnt ? (
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: hel ? 1 : 0, transitionProperty: "opacity", transitionDuration: 200 }]} pointerEvents="none">
            <Bild source={rontgen} style={StyleSheet.absoluteFill} accessible={hel} accessibilityLabel={hel ? altRontgen : undefined} />
          </Animated.View>
        ) : (
          <>
            <Animated.View style={[stil.glugg, { width: D, height: D, borderRadius: D / 2 }, glugg]} pointerEvents="none">
              <Animated.View style={[{ position: "absolute", width: bredd, height: hojd, transformOrigin: [0, 0, 0] }, motvikt]}>
                <Bild source={rontgen} style={{ width: bredd, height: hojd }} accessible={hel} accessibilityLabel={hel ? altRontgen : undefined} />
              </Animated.View>
            </Animated.View>
            <Animated.View style={[stil.ring, { width: D + RINGBREDD * 2, height: D + RINGBREDD * 2, borderRadius: D }, ring]} pointerEvents="none" />
          </>
        )}
        {children}
      </View>
    </GestureDetector>
  );
}

const stil = StyleSheet.create({
  glugg: { position: "absolute", left: 0, top: 0, overflow: "hidden", backgroundColor: farger.natt },
  ring: { position: "absolute", left: 0, top: 0, borderWidth: RINGBREDD, borderColor: farger.kalk },
});
