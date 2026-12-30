import { useRouter } from "expo-router";
import { Linking, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Hjalplankar } from "@/komponenter/Hjalplankar";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Tryck } from "@/komponenter/Tryck";
import { exempelfot, narmast } from "@/lib/passa";
import { useFotpass } from "@/lib/kund";
import { pagolvet } from "@/lib/sajten";
import { useSkor } from "@/lib/skor";
import { t } from "@/lib/texter";
import { punkten, verktygsbild } from "@/lib/verktygsbild";
import { verktygsgrupper, verktygsvag, type Verktygsgrupp, type Verktygsnamn } from "@/lib/verktygen";

/** Alla verktyg på ett ställe: ett foto var, i tre rader att dra i sidled. */
export default function Verktyg() {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const pass = useFotpass();
  const sko = useSkor().find((s) => s.modell);
  /* Kameran finns på sajten. Utan sajtens adress går den inte att öppna, och då visas inte verktyget. */
  const golv = sko ? pagolvet(sko, narmast(sko, pass?.par ?? exempelfot).eu) : null;
  /* Nästa kort sticker alltid fram i kanten, så att det syns att raden går att dra. */
  const bredd = Math.min(width * (fontScale > 1.4 ? 0.78 : 0.6), 300);
  return (
    <Skarm utanFlikar>
      <Topprad />
      <View style={stil.del}>
        <Text sort="rubrik">{t("verktyg.rubrik")}</Text>
        <Text>{t("app.verktyg.ingress")}</Text>
      </View>
      {(Object.keys(verktygsgrupper) as Verktygsgrupp[]).map((g) => (
        <View key={g} style={stil.grupp}>
          <Text sort="mellan" accessibilityRole="header" style={stil.namn}>{t(`verktyg.grupp.${g}`)}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={stil.rad} snapToInterval={bredd + 10} snapToAlignment="start" decelerationRate="fast">
            {verktygsgrupper[g].map((n) => {
              if (n === "golvet") return golv && <Kort key={n} namn={n} bredd={bredd} gor={() => void Linking.openURL(golv)} />;
              /* Hyllan läggs under dess verktyg, så att vägen tillbaka leder dit. */
              return <Kort key={n} namn={n} bredd={bredd} gor={() => router.navigate(verktygsvag[n], { withAnchor: true })} />;
            })}
          </ScrollView>
        </View>
      ))}
      <Hjalplankar />
    </Skarm>
  );
}

function Kort({ namn, bredd, gor }: { namn: Verktygsnamn; bredd: number; gor: () => void }) {
  const [source, punkt] = verktygsbild(namn);
  const [titel, text] = [t(`verktyg.${namn}.namn`), t(`verktyg.${namn}.text`)];
  return (
    <Tryck ner={0.985} accessibilityRole="link" accessibilityLabel={`${titel}. ${text}`} onPress={gor} style={{ width: bredd }}>
      <Bild source={source} contentPosition={punkten(punkt)} style={{ width: bredd, height: bredd }} accessible={false} />
      <View style={stil.ord}><Text sort="stark">{titel}</Text><Text sort="liten" farg="tyst">{text}</Text></View>
    </Tryck>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 8 },
  grupp: { paddingTop: 30 },
  namn: { paddingHorizontal: SIDA, paddingBottom: 12 },
  rad: { paddingHorizontal: SIDA, gap: 10 },
  ord: { paddingTop: 10, gap: 2 },
});
