import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useLjus } from "./Ljus";
import { Text } from "./Text";

/** Namn och värde på var sin sida. Med stor text står de under varandra, så att inget ord bryts på mitten. */
export function Uppgifter({ rader }: { rader: readonly (readonly [string, string])[] }) {
  const ljus = useLjus();
  const under = useWindowDimensions().fontScale > 1.25;
  return (
    <View>
      {rader.map(([namn, varde]) => (
        <View key={namn} accessible style={[stil.rad, under && stil.under, { borderTopColor: ljus.kant }]}>
          <Text farg="tyst" style={!under && stil.namn}>{namn}</Text>
          <Text style={!under && stil.varde}>{varde}</Text>
        </View>
      ))}
    </View>
  );
}

const stil = StyleSheet.create({
  rad: { flexDirection: "row", gap: 12, paddingVertical: 12, borderTopWidth: 1 },
  under: { flexDirection: "column", gap: 2 },
  namn: { width: 130 },
  varde: { flex: 1 },
});
