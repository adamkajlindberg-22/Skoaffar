import { useRouter } from "expo-router";
import { Linking, StyleSheet, useWindowDimensions, View } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Verktygsrad } from "@/komponenter/Verktygsrad";
import { scener } from "@/lib/bilder";
import { exempelfot, narmast } from "@/lib/passa";
import { useFotpass } from "@/lib/kund";
import { pagolvet } from "@/lib/sajten";
import { useSkor } from "@/lib/skor";
import { t } from "@/lib/texter";
import { verktygsgrupper, verktygsvag, type Verktygsgrupp } from "@/lib/verktygen";

/** Alla verktyg på ett ställe. */
export default function Verktyg() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const pass = useFotpass();
  const sko = useSkor().find((s) => s.modell);
  /* Kameran finns på sajten. Utan sajtens adress går den inte att öppna, och då visas inte raden. */
  const golv = sko ? pagolvet(sko, narmast(sko, pass?.par ?? exempelfot).eu) : null;
  return (
    <Skarm utanFlikar>
      <Topprad />
      <View style={stil.del}>
        <Text sort="rubrik">{t("verktyg.rubrik")}</Text>
        <Text>{t("app.verktyg.ingress")}</Text>
      </View>
      <Bild source={scener.disk} style={{ width, height: width * 0.5, marginTop: 20 }} accessible={false} />
      {(Object.keys(verktygsgrupper) as Verktygsgrupp[]).map((g) => (
        <View key={g} style={stil.grupp}>
          <Text sort="mellan" accessibilityRole="header" style={stil.namn}>{t(`verktyg.grupp.${g}`)}</Text>
          {verktygsgrupper[g].map((n) => {
            if (n === "golvet") return golv && <Verktygsrad key={n} namn={n} gor={() => void Linking.openURL(golv)} />;
            /* Hyllan läggs under dess verktyg, så att vägen tillbaka leder dit. */
            return <Verktygsrad key={n} namn={n} gor={() => router.navigate(verktygsvag[n], { withAnchor: true })} />;
          })}
        </View>
      ))}
    </Skarm>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 8 },
  grupp: { paddingHorizontal: SIDA, paddingTop: 28 },
  namn: { paddingBottom: 10 },
});
