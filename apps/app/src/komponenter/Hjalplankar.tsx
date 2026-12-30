import { Linking, StyleSheet, View } from "react-native";
import { sidlank, type Sida } from "@/lib/sajten";
import { t } from "@/lib/texter";
import { Knapp } from "./Knapp";
import { SIDA } from "./Skarm";
import { Text } from "./Text";

const lankar = ["kundservice", "frakt", "angra", "reklamation", "villkor", "integritet"] as const satisfies readonly Sida[];

/** Sidorna som lagen och appbutikerna kräver att man når ur appen. De ligger på sajten, så utan dess adress visas inget. */
export function Hjalplankar() {
  if (!sidlank("angra")) return null;
  return (
    <View style={stil.del}>
      <Text sort="stark" accessibilityRole="header">{t("sidfot.hjalp")}</Text>
      <View style={stil.rad}>
        {lankar.map((s) => <Knapp key={s} sort="text" lank onPress={() => void Linking.openURL(sidlank(s)!)}>{t(`sidfot.${s}`)}</Knapp>)}
      </View>
    </View>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, paddingTop: 28, paddingBottom: 12, gap: 4 },
  rad: { flexDirection: "row", flexWrap: "wrap", columnGap: 24 },
});
