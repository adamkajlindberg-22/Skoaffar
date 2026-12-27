import type { Sko } from "@kardua/shopify";
import { ScrollView, StyleSheet } from "react-native";
import { bild } from "@/lib/bilder";
import { kannVal } from "@/lib/kann";
import { t } from "@/lib/texter";
import { Bild } from "./Bild";
import { useLjus } from "./Ljus";
import { SIDA } from "./Skarm";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/** En rad med skor att välja mellan i Studion. */
export function Skovaljare({ skor, vald, valj, av = false }: { skor: readonly Sko[]; vald: string; valj: (handle: string) => void; av?: boolean }) {
  const ljus = useLjus();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={stil.rulle} contentContainerStyle={stil.rad} accessibilityRole="radiogroup" accessibilityLabel={t("app.studion.vilkenSko")}>
      {skor.map((s) => {
        const ar = s.handle === vald;
        return (
          <Tryck key={s.handle} disabled={av} accessibilityRole="radio" accessibilityState={{ checked: ar, disabled: av }} aria-checked={ar} accessibilityLabel={s.namn} onPress={() => { if (!ar) kannVal(); valj(s.handle); }} style={[stil.sko, { borderColor: ar ? ljus.lank : "transparent" }]}>
            <Bild source={bild(s.bilder.kort, 80)} style={stil.bild} accessible={false} />
            <Text sort={ar ? "knapp" : "liten"} numberOfLines={1} maxFontSizeMultiplier={1.3}>{s.namn}</Text>
          </Tryck>
        );
      })}
    </ScrollView>
  );
}

const stil = StyleSheet.create({
  rulle: { flexGrow: 0 },
  rad: { paddingHorizontal: SIDA - 3, paddingVertical: 14, gap: 6 },
  sko: { borderWidth: 3, padding: 3, gap: 4, width: 92 },
  bild: { width: 80, height: 80 },
});
