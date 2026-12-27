import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useLjus } from "./Ljus";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

interface Props {
  children: string;
  onPress?: () => void;
  /** Högst en huvudknapp per skärm. Resten är ram eller text. */
  sort?: "huvud" | "ram" | "text";
  av?: boolean;
  lank?: boolean;
  etikett?: string;
  farg?: "text" | "lank" | "fel";
  style?: StyleProp<ViewStyle>;
}

export function Knapp({ children, onPress, sort = "huvud", av = false, lank = false, etikett, farg = "text", style }: Props) {
  const ljus = useLjus();
  const gemensamt = { accessibilityRole: lank ? ("link" as const) : ("button" as const), accessibilityLabel: etikett, accessibilityState: { disabled: av }, disabled: av, onPress };
  if (sort === "text") {
    return (
      <Tryck {...gemensamt} hitSlop={{ left: 8, right: 8 }} style={[stil.text, style]}>
        <View style={[stil.streck, { borderBottomColor: av ? "transparent" : ljus[farg] }]}><Text sort="knapp" farg={av ? "tyst" : farg}>{children}</Text></View>
      </Tryck>
    );
  }
  const fylld = sort === "huvud" && !av;
  return (
    <Tryck {...gemensamt} style={[stil.knapp, { backgroundColor: fylld ? ljus.knapp : "transparent", borderColor: av ? ljus.kant : fylld ? ljus.knapp : ljus.text }, style]}>
      <Text sort="knapp" style={[stil.mitt, { color: av ? ljus.tyst : fylld ? ljus.knapptext : ljus.text }]}>{children}</Text>
    </Tryck>
  );
}

const stil = StyleSheet.create({
  knapp: { minHeight: 52, paddingHorizontal: 20, paddingVertical: 12, borderWidth: 2, borderRadius: 6, justifyContent: "center", alignItems: "center" },
  mitt: { textAlign: "center" },
  text: { minHeight: 48, justifyContent: "center", alignSelf: "flex-start" },
  streck: { borderBottomWidth: 2, paddingBottom: 1 },
});
