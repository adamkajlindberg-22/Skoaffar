import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeInUp, useReducedMotion } from "react-native-reanimated";
import { bild, scener } from "@/lib/bilder";
import { fotoUri } from "@/lib/foto";
import type { Hyllsko } from "@/lib/kund";
import { finnSko } from "@/lib/skor";
import { Bild } from "./Bild";
import { former, KARTONG } from "./Vagg";

/* Utsnittet ur sajtens foto, i andelar av dess bredd och höjd. Samma som i skript/bilder.mjs. */
const UTSNITT = { x: 0.185, y: 0.14, b: 0.76, h: 0.8 };
const HOJD = (UTSNITT.h * 9) / (UTSNITT.b * 16);
/** Platserna på bänken, från väskan och utåt, och bänkens höjd. Andelar av hela fotot, samma som på sajten. */
const PLATSER = [0.58, 0.425, 0.27];
const GOLV = (0.676 - UTSNITT.y) / UTSNITT.h;
const BREDD = { kangor: 0.132, ballerinor: 0.146, kartong: 0.125, lag: 0.166 };

/** Paren som ska med, framställda på bänken bredvid resväskan. */
export function Bank({ skor, alt }: { skor: readonly Hyllsko[]; alt: string }) {
  const { width } = useWindowDimensions();
  const lugnt = useReducedMotion();
  const hojd = width * HOJD;
  return (
    <View style={{ width, height: hojd, overflow: "hidden" }} accessible accessibilityRole="image" accessibilityLabel={alt}>
      <Bild source={scener.packa} style={StyleSheet.absoluteFill} accessible={false} />
      {skor.slice(0, PLATSER.length).map((s, i) => (
        <Animated.View key={s.id} entering={lugnt ? undefined : FadeInUp.duration(260)} style={{ position: "absolute", top: 0, left: ((PLATSER[i]! - UTSNITT.x) / UTSNITT.b) * width, height: hojd * GOLV }}>
          <Paret sko={s} foto={width / UTSNITT.b} />
        </Animated.View>
      ))}
    </View>
  );
}

function Paret({ sko, foto }: { sko: Hyllsko; foto: number }) {
  const ur = finnSko(sko.handle);
  const tavla = sko.foto ? { uri: fotoUri(sko.foto) } : ur && !ur.bilder.fri ? bild(ur.bilder.kort, 84) : null;
  if (tavla) return <Bild source={tavla} style={[stil.tavla, { width: foto * 0.09, height: foto * 0.1125, left: -foto * 0.045 }]} accessible={false} />;
  const sort = ur ? (ur.kategori in former ? (ur.kategori as keyof typeof former) : "lag") : "kartong";
  const b = BREDD[sort] * foto;
  const h = b * former[sort].h;
  return <Bild source={bild(ur?.bilder.fri ?? KARTONG, b)} contentFit="contain" contentPosition="bottom" style={{ position: "absolute", left: -b / 2, bottom: -former[sort].fot * h, width: b, height: h }} accessible={false} />;
}

const stil = StyleSheet.create({
  tavla: { position: "absolute", bottom: 0, borderWidth: 3, borderColor: "#FBFAF7", boxShadow: "3px 2px 6px rgba(20, 24, 46, 0.38)" },
});
