import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useLjus } from "./Ljus";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/** En ruta att kryssa i. Hela raden går att trycka på. */
export function Kryss({ ikryssad, satt, children }: { ikryssad: boolean; satt: (v: boolean) => void; children: string }) {
  const ljus = useLjus();
  return (
    <Tryck ner={0.99} accessibilityRole="checkbox" accessibilityState={{ checked: ikryssad }} aria-checked={ikryssad} accessibilityLabel={children} onPress={() => satt(!ikryssad)} style={stil.rad}>
      <View style={[stil.ruta, { borderColor: ikryssad ? ljus.text : ljus.falt, backgroundColor: ikryssad ? ljus.text : "transparent" }]}>
        {ikryssad && <Svg width={18} height={18} viewBox="0 0 18 18"><Path d="M3.5 9.5l3.6 3.6L14.5 5" fill="none" stroke={ljus.botten} strokeWidth={2.4} /></Svg>}
      </View>
      <Text style={stil.text}>{children}</Text>
    </Tryck>
  );
}

const stil = StyleSheet.create({
  rad: { flexDirection: "row", gap: 12, minHeight: 48, paddingVertical: 6 },
  ruta: { width: 26, height: 26, borderWidth: 2, borderRadius: 4, alignItems: "center", justifyContent: "center" },
  text: { flex: 1 },
});
