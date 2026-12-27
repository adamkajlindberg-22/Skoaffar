import type { Timme } from "@kardua/passform";
import { StyleSheet, View } from "react-native";
import { skrivTal, t } from "@/lib/texter";
import { useLjus } from "./Ljus";
import { Text } from "./Text";

const HOJD = 64;

/** Dagens väder. Stapeln är regnet i mm, siffran är graderna. */
export function Vaderstaplar({ timmar, min, max }: { timmar: readonly Timme[]; min: number; max: number }) {
  const ljus = useLjus();
  const dag = timmar.filter((x) => x.tim >= 8 && x.tim <= 18 && x.tim % 2 === 0);
  const topp = Math.max(1.2, ...dag.map((x) => x.mm));
  const upplast = [t("app.dagens.staplar", { min: skrivTal(min), max: skrivTal(max) }), ...dag.map((x) => t("app.dagens.timme", { tid: x.tim, grad: skrivTal(Math.round(x.grad)), mm: skrivTal(Math.round(x.mm * 10) / 10) }))].join(" ");
  return (
    <View style={stil.rad} accessible accessibilityRole="image" accessibilityLabel={upplast}>
      {dag.map((x) => (
        <View key={x.tim} style={stil.timme}>
          <Text sort="knapp" maxFontSizeMultiplier={1.5}>{skrivTal(Math.round(x.grad))}°</Text>
          <View style={{ width: 26, height: Math.max(2, (x.mm / topp) * HOJD), backgroundColor: ljus.lank }} />
          <Text sort="liten" farg="tyst" maxFontSizeMultiplier={1.5}>{String(x.tim).padStart(2, "0")}</Text>
        </View>
      ))}
    </View>
  );
}

const stil = StyleSheet.create({
  rad: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  timme: { alignItems: "center", gap: 5, flex: 1 },
});
