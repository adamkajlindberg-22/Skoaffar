import { ledsnore, rorelse, rosett, siffrering } from "@kardua/design";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { kurva } from "@/lib/rorelse";
import { useLjus } from "./Ljus";
import { Text } from "./Text";

/* Snöret syns en gång per skärm och betyder alltid något: vald storlek, hämtar, måttband eller klart. */
const Bana = Animated.createAnimatedComponent(Path);
const mjuk = Easing.bezier(0.45, 0.05, 0.15, 1);

/* Banornas längder, mätta en gång i en webbläsare. Telefonen kan inte räkna ut dem själv. */
const RING = 306;
const OGLOR = 492;
const ANDAR = 78;
const LED = 806;

/** Snöret som slår en ögla runt den valda siffran. Finns bara där det syns, så tio storlekar kostar inte tio snören. */
export function Ogla({ slas, bredd, hojd }: { slas: boolean; bredd: number; hojd: number }) {
  const { snore } = useLjus();
  const lugnt = useReducedMotion();
  const kvar = useSharedValue(slas && !lugnt ? RING : 0);
  useEffect(() => {
    kvar.set(withTiming(0, { duration: lugnt ? 0 : rorelse.rontgen, easing: kurva }));
  }, [lugnt, kvar]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: kvar.get(), strokeOpacity: kvar.get() >= RING - 1 ? 0 : 1 }));
  return (
    <Svg width={bredd} height={hojd} style={StyleSheet.absoluteFill} viewBox="-6 -9 112 75" preserveAspectRatio="none" pointerEvents="none">
      <Bana d={siffrering.d} fill="none" stroke={snore} strokeWidth={3.6} strokeLinecap="round" strokeDasharray={[RING, RING]} animatedProps={props} />
    </Svg>
  );
}

/** Snöret träs medan något hämtas. */
export function Tradning({ text }: { text: string }) {
  const { snore } = useLjus();
  const lugnt = useReducedMotion();
  const kvar = useSharedValue(LED);
  useEffect(() => {
    if (!lugnt) kvar.set(withRepeat(withTiming(0, { duration: 1700, easing: mjuk }), -1));
  }, [lugnt, kvar]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: kvar.get() }));
  return (
    <View style={stil.tradning} accessible accessibilityRole="progressbar" accessibilityLabel={text} accessibilityLiveRegion="polite">
      <Svg width={116} height={18} viewBox="-20 0 580 90"><Bana d={ledsnore} fill="none" stroke={snore} strokeWidth={13} strokeDasharray={lugnt ? undefined : [LED * 0.34, LED * 0.66]} animatedProps={props} /></Svg>
      <Text farg="tyst" style={stil.vaxer}>{text}</Text>
    </View>
  );
}

const [oglor = "", andar = ""] = rosett.d.split(" M");

/** Rosetten knyts när något är klart. */
export function Rosett({ bredd = 132 }: { bredd?: number }) {
  const { snore } = useLjus();
  const lugnt = useReducedMotion();
  const forst = useSharedValue(lugnt ? 0 : OGLOR);
  const sist = useSharedValue(lugnt ? 0 : ANDAR);
  useEffect(() => {
    if (lugnt) return;
    forst.set(withDelay(200, withTiming(0, { duration: 1100, easing: mjuk })));
    sist.set(withDelay(1100, withTiming(0, { duration: 420, easing: kurva })));
  }, [lugnt, forst, sist]);
  const a = useAnimatedProps(() => ({ strokeDashoffset: forst.get() }));
  const b = useAnimatedProps(() => ({ strokeDashoffset: sist.get(), strokeOpacity: sist.get() >= ANDAR ? 0 : 1 }));
  return (
    <Svg width={bredd} height={(bredd * 145) / 175} viewBox={rosett.viewBox} aria-hidden>
      <Bana d={oglor} fill="none" stroke={snore} strokeWidth={7} strokeLinejoin="round" strokeDasharray={[OGLOR, OGLOR]} animatedProps={a} />
      <Bana d={`M${andar}`} fill="none" stroke={snore} strokeWidth={7} strokeDasharray={[ANDAR, ANDAR]} animatedProps={b} />
    </Svg>
  );
}

const stil = StyleSheet.create({ tradning: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 16, minHeight: 48 }, vaxer: { flex: 1, minWidth: 180 } });
