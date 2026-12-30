import { useRouter, type Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { scener } from "@/lib/bilder";
import { t } from "@/lib/texter";
import { Bild } from "./Bild";
import { Hjalplankar } from "./Hjalplankar";
import { Knapp } from "./Knapp";
import { useLjus } from "./Ljus";
import { SIDA } from "./Skarm";
import { Text } from "./Text";

const steg: { namn: "innan" | "valet" | "hemma" | "sedan"; vag: Href }[] = [
  { namn: "innan", vag: "/fotpass" },
  { namn: "valet", vag: "/fraga" },
  { namn: "hemma", vag: "/hyllan/prova" },
  { namn: "sedan", vag: "/hyllan" },
];

/** Det alla kunder får, från första måttet till sista lagningen. Samma löften som på sajtens startsida. */
export function Erbjudandet({ bredd }: { bredd: number }) {
  const router = useRouter();
  const ljus = useLjus();
  return (
    <View style={stil.scen}>
      <Bild source={scener.verkstad} style={{ width: bredd, height: bredd * 0.62 }} accessible={false} />
      <View style={stil.ord}>
        <Text sort="rubrik" accessibilityRole="header">{t("start.erbjudande.rubrik")}</Text>
        <Text>{t("start.erbjudande.text")}</Text>
      </View>
      <View style={stil.lista}>
        {steg.map(({ namn, vag }) => (
          <View key={namn} style={[stil.steg, { borderTopColor: ljus.kant }]}>
            <Text sort="mellan" accessibilityRole="header">{t(`start.erbjudande.${namn}.rubrik`)}</Text>
            <Text farg="tyst">{t(`start.erbjudande.${namn}.text`)}</Text>
            <Knapp sort="text" farg="lank" onPress={() => router.push(vag)} style={{ alignSelf: "flex-start" }}>{namn === "hemma" ? t("verktyg.provrundan.namn") : t(`start.erbjudande.${namn}.lank`)}</Knapp>
          </View>
        ))}
        <Knapp sort="ram" onPress={() => router.push("/verktyg")} style={{ marginTop: 14 }}>{t("app.verktyg.alla")}</Knapp>
      </View>
      <Hjalplankar />
    </View>
  );
}

const stil = StyleSheet.create({
  scen: { paddingTop: 28, paddingBottom: 32, gap: 24 },
  ord: { paddingHorizontal: SIDA, gap: 8 },
  lista: { paddingHorizontal: SIDA },
  steg: { borderTopWidth: 1, paddingTop: 18, paddingBottom: 10, gap: 6 },
});
