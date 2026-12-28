import type { Sko } from "@kardua/shopify";
import { StyleSheet, View } from "react-native";
import { bild } from "@/lib/bilder";
import { kannVal } from "@/lib/kann";
import { sprak, t } from "@/lib/texter";
import { Bild } from "./Bild";
import { useLjus } from "./Ljus";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/** Samma sko i andra färger. Namnet står under, för en annan färg kan ha en egen läst. */
export function Fargval({ sko, skor, valj }: { sko: Sko; skor: readonly Sko[]; valj: (handle: string) => void }) {
  const ljus = useLjus();
  /* Samma ordning på alla skorna, annars byter bilderna plats när man väljer. */
  const farger = skor.filter((s) => s === sko || sko.syskon.includes(s.handle));
  if (farger.length < 2) return null;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t("produkt.farger")} style={stil.rad}>
      {farger.map((s) => {
        const vald = s === sko;
        return (
          <Tryck key={s.handle} accessibilityRole="radio" accessibilityState={{ checked: vald }} aria-checked={vald} accessibilityLabel={`${s.namn}. ${s.rubrik[sprak]}`} onPress={() => { if (!vald) { kannVal(); valj(s.handle); } }} style={[stil.sko, { borderColor: vald ? ljus.lank : "transparent" }]}>
            <Bild source={bild(s.bilder.kort, 72)} style={stil.bild} accessible={false} />
            <Text sort={vald ? "knapp" : "liten"} numberOfLines={1} maxFontSizeMultiplier={1.3} style={stil.namn}>{s.namn}</Text>
          </Tryck>
        );
      })}
    </View>
  );
}

const stil = StyleSheet.create({
  /* Ramen ligger utanför bilden, så raden börjar lika långt till vänster som texten. */
  rad: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6, gap: 2 },
  sko: { borderWidth: 3, padding: 3, gap: 4 },
  bild: { width: 68, height: 68 },
  namn: { maxWidth: 68 },
});
