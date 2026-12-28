import type { Snorningsnamn } from "@kardua/passform";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { scener, snoren } from "@/lib/bilder";
import { Bild } from "./Bild";

/* Fotot är ett brett utsnitt med skon i mitten, och snöret ligger på en egen del av det. Måtten är punkter i originalet, samma som i skript/bilder.mjs och sajtens rita.ts. */
const FOTO = { x: 46, y: 1240, b: 3538, h: 2480 };
const SNORE = { x: 1200, y: 1290, b: 1240, h: 2310 };

/** Den fotograferade skon med snöret så långt som steget har kommit. */
export function Snorbild({ namn, steg, alt }: { namn: Snorningsnamn; steg: number; alt: string }) {
  const { width, height } = useWindowDimensions();
  /* Aldrig högre än halva skärmen, så att stegen syns samtidigt, men så hög att golvet i fotot når ut till kanterna. */
  const hojd = Math.max(Math.min(width, Math.round(height * 0.47)), Math.ceil((width * FOTO.h) / FOTO.b));
  const k = hojd / FOTO.h;
  return (
    <View style={{ width, height: hojd, overflow: "hidden" }} accessible accessibilityRole="image" accessibilityLabel={alt}>
      <View style={{ width: FOTO.b * k, height: hojd, left: (width - FOTO.b * k) / 2 }}>
        <Bild source={scener.snorning} style={StyleSheet.absoluteFill} accessible={false} />
        <Bild source={snoren[namn][steg - 1]} contentFit="fill" style={{ position: "absolute", left: (SNORE.x - FOTO.x) * k, top: (SNORE.y - FOTO.y) * k, width: SNORE.b * k, height: SNORE.h * k }} accessible={false} />
      </View>
    </View>
  );
}
