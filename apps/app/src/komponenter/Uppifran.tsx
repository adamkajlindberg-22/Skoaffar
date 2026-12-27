import { ovanifran, rorelse } from "@kardua/design";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useDerivedValue, useReducedMotion, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { scener } from "@/lib/bilder";
import { kurva } from "@/lib/rorelse";
import { skrivTal, t } from "@/lib/texter";
import { Bild } from "./Bild";
import { useLjus } from "./Ljus";
import { Text } from "./Text";

interface Props {
  /** Fotens längd i mm. */
  fot: number;
  /** Skons innermått i mm. */
  sko: number;
  storlek: number;
  /** Plats på skärmen för de 350 millimetrarna. */
  langd: number;
  /** Tårna uppåt, som när man tittar ner på sina egna fötter. */
  staende?: boolean;
  /** Bilden visar en sneaker. Andra skor ritas som en kontur, så att den inte lovar en sula de inte har. */
  ritad?: boolean;
  matt?: boolean;
}

const BREDD = 350;
const HOJD = 140;
/** Fotens längd i röntgenbilden, i mm. */
const FOTLANGD = 267;
const HAL = 20; // mm från bildens kant till hälen

/** Foten i skon, sedd uppifrån och i rätt skala mot varandra. Bilderna är måttsatta: hela längden är 350 mm. */
export function Uppifran({ fot, sko, storlek, langd, staende = false, ritad = false, matt = false }: Props) {
  const ljus = useLjus();
  const lugnt = useReducedMotion();
  const u = langd / BREDD;
  const [b, h] = [BREDD * u, HOJD * u];
  const tid = { duration: lugnt ? 0 : rorelse.rontgen, easing: kurva };
  const skon = useDerivedValue(() => withTiming(sko, tid));
  const foten = useDerivedValue(() => withTiming(fot, tid));
  const skolager = useAnimatedStyle(() => ({ transform: [{ scale: skon.get() / ovanifran.skolangd }] }));
  const fotlager = useAnimatedStyle(() => ({ transform: [{ scale: foten.get() / FOTLANGD }] }));
  const tan = useAnimatedStyle(() => ({ transform: [{ translateX: (HAL + 3 + foten.get()) * u }] }));
  const front = useAnimatedStyle(() => ({ transform: [{ translateX: (HAL + skon.get()) * u }] }));
  const luft = Math.round(sko - fot);
  /* Texten vid måtten ligger utanför den vridna bilden, annars skulle den läsas på högkant. */
  const mitten = b - (HAL + (sko + fot + 3) / 2) * u;

  return (
    <View style={{ width: staende ? h : b, height: staende ? b : h }} accessible accessibilityRole="image" accessibilityLabel={`${t("passning.bild", { storlek: skrivTal(storlek) })}. ${luft >= 0 ? t("app.rontgen.luft", { mm: luft }) : t("app.rontgen.langre", { mm: -luft })}`}>
      <View style={[{ position: "absolute", width: b, height: h }, staende && { left: (h - b) / 2, top: (b - h) / 2, transform: [{ rotate: "-90deg" }] }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [HAL * u, h / 2, 0] }, skolager]}>
          {ritad ? (
            <Svg width={b} height={h} viewBox={`-${HAL} -${HOJD / 2} ${BREDD} ${HOJD}`}>
              <Path d={ovanifran.yttre} fill={ljus.yta} stroke={ljus.tyst} strokeWidth={2} />
              <Path d={ovanifran.inre} fill="none" stroke={ljus.tyst} strokeWidth={1} strokeOpacity={0.6} />
            </Svg>
          ) : <Bild source={scener.ovanSko} style={StyleSheet.absoluteFill} contentFit="fill" />}
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [(HAL + 3) * u, h / 2, 0] }, fotlager]}>
          <Bild source={scener.ovanFot} style={StyleSheet.absoluteFill} contentFit="fill" />
        </Animated.View>
        {matt && [tan, front].map((s, i) => <Animated.View key={i} style={[stil.streck, { height: h * 1.1, top: h * 0.05, backgroundColor: ljus.text }, s]} />)}
      </View>
      {matt && staende && (
        <View style={[stil.matt, { left: h * 1.17, top: mitten - 40 }]} pointerEvents="none">
          <Text sort="mellan" accessibilityRole="none" maxFontSizeMultiplier={1.2} numberOfLines={1} style={luft <= -10 && stil.lang}>{t("gemensamt.mm", { tal: skrivTal(luft) }).replace(" ", "\u00a0")}</Text>
        </View>
      )}
    </View>
  );
}

const stil = StyleSheet.create({
  streck: { position: "absolute", left: -1, width: 2 },
  matt: { position: "absolute", height: 80, width: 120, justifyContent: "center" },
  /* Minus och två siffror är bredare än platsen bredvid skon på en smal telefon. */
  lang: { fontSize: 20 },
});
