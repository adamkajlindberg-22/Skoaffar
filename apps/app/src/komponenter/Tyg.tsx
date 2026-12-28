import { StyleSheet, View } from "react-native";
import { scener } from "@/lib/bilder";
import { Bild } from "./Bild";

/** Ett tygprov med klippt kant. Formen färgas, och väven ligger som skuggor ovanpå. */
export function Tyg({ ton, bredd }: { ton: string; bredd: number }) {
  return (
    <View style={{ width: bredd, height: bredd / 1.4 }} accessible={false}>
      <Bild source={scener.tygform} tintColor={ton} contentFit="fill" style={StyleSheet.absoluteFill} />
      <Bild source={scener.tygvav} contentFit="fill" style={StyleSheet.absoluteFill} />
    </View>
  );
}
