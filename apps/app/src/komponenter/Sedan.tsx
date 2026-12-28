import { useRouter } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { t } from "@/lib/texter";
import { punkten, verktygsbild } from "@/lib/verktygsbild";
import { verktygsvag, type Verktygsnamn } from "@/lib/verktygen";
import { Bild } from "./Bild";
import { Knapp } from "./Knapp";
import { useLjus } from "./Ljus";
import { SIDA } from "./Skarm";
import { Text } from "./Text";

const nasta = {
  fotpasset: "valj", rontgen: "jamfor", matcha: "studion", jamfor: "valj", studion: "matcha", provrundan: "hyllan",
  dagens: "skovard", snorningen: "provrundan", packa: "skovard", skovard: "hyllan",
} as const satisfies Partial<Record<Verktygsnamn, Exclude<Verktygsnamn, "golvet">>>;

/** Sist på varje verktyg: det man oftast vill göra härnäst. Samma steg och ord som på sajten. */
export function Sedan({ fran, utanFoto = false }: { fran: keyof typeof nasta; /** Där en bild redan står kvar överst. */ utanFoto?: boolean }) {
  const ljus = useLjus();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const till = nasta[fran];
  const [source, punkt] = verktygsbild(till);
  return (
    <View style={stil.band}>
      {utanFoto ? <View style={[stil.kant, { borderTopColor: ljus.kant }]} /> : <Bild source={source} contentPosition={punkten(punkt)} style={{ width, height: width * 0.72 }} accessible={false} />}
      <View style={stil.text}>
        <Text sort="rubrik">{t(`sedan.${fran}.rubrik`)}</Text>
        <Text>{t(`sedan.${fran}.text`)}</Text>
        <Knapp sort="ram" style={stil.knapp} onPress={() => router.navigate(verktygsvag[till], { withAnchor: true })}>{t(`sedan.${fran}.knapp`)}</Knapp>
      </View>
    </View>
  );
}

const stil = StyleSheet.create({
  band: { marginTop: 44, marginBottom: -8 },
  kant: { marginHorizontal: SIDA, borderTopWidth: 1 },
  text: { paddingHorizontal: SIDA, paddingTop: 20, gap: 10 },
  knapp: { alignSelf: "flex-start", marginTop: 6 },
});
