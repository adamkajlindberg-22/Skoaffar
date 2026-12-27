import { farger } from "@kardua/design";
import { StyleSheet, Switch, View } from "react-native";
import { useLjus } from "./Ljus";
import { Text } from "./Text";

/** Av eller på, med telefonens eget reglage. */
export function Reglage({ pa, satt, etikett, hjalp }: { pa: boolean; satt: (pa: boolean) => void; etikett: string; hjalp: string }) {
  const ljus = useLjus();
  /* Webbläsarens reglage har en egen färg för knoppen. På telefonen gör raden ingenting. */
  const webb = process.env.EXPO_OS === "web" ? { activeThumbColor: farger.vit } : null;
  return (
    <View style={stil.rad}>
      <Text sort="stark" style={stil.text} importantForAccessibility="no" accessibilityElementsHidden>{etikett}</Text>
      <Switch {...webb} value={pa} onValueChange={satt} accessibilityLabel={etikett} accessibilityHint={hjalp} trackColor={{ true: ljus.lank, false: ljus.falt }} thumbColor={farger.vit} ios_backgroundColor={ljus.falt} />
    </View>
  );
}

const stil = StyleSheet.create({ rad: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 48 }, text: { flex: 1 } });
