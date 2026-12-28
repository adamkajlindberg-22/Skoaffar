import { rorelse } from "@kardua/design";
import { StyleSheet, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { matchfoton, scener } from "@/lib/bilder";
import type { Fotosko } from "@/lib/matcha";
import { Bild } from "./Bild";

/** Någon vid ett bord. Byxorna är vita i fotot, färgas med plaggets färg och får tillbaka sina veck. */
export function Byxor({ ton, sko, bredd, hojd, alt }: { ton: string; sko: Fotosko; bredd: number; hojd: number; alt: string }) {
  const lugnt = useReducedMotion();
  /* Fotot är kvadratiskt. Är rutan lägre syns golvet och skorna, och taket klipps bort. */
  const lager = [stil.lager, { width: bredd, height: bredd }];
  return (
    <View style={{ width: bredd, height: hojd, overflow: "hidden" }} accessible accessibilityRole="image" accessibilityLabel={alt}>
      <Bild source={matchfoton[sko]} transition={lugnt ? 0 : rorelse.delad} style={lager} />
      <Bild source={scener.byxor} tintColor={ton} style={lager} />
      <Bild source={scener.veck} style={lager} />
    </View>
  );
}

const stil = StyleSheet.create({ lager: { position: "absolute", left: 0, bottom: 0 } });
