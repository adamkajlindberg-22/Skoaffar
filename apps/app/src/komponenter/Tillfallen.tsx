import { appsnitt } from "@kardua/design";
import { tillfallen, type Tillfalle } from "@kardua/shopify";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { scener } from "@/lib/bilder";
import { t } from "@/lib/texter";
import { punkten } from "@/lib/verktygsbild";
import { Bild } from "./Bild";
import { SIDA } from "./Skarm";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/** Ett miljöfoto per tillfälle, samma som på sajten, och punkten som alltid ska synas. */
const foton: Record<Tillfalle, [foto: number, punkt: [x: number, y: number]]> = {
  regn: [scener.regn, [50, 70]], kontor: [scener.kontor, [62, 84]], fest: [scener.dans, [60, 82]], lopning: [scener.kullersten, [50, 60]],
  skog: [scener.skogen, [48, 50]], sommar: [scener.bryggan, [62, 60]], hemma: [scener.golvet, [50, 72]],
};
const GLIPA = 3;

/** Vad man ska göra, som foton från kant till kant: ett brett och sedan två i bredd. Utan `hojd` bestämmer fotona själva hur höga raderna är. */
export function Tillfallen({ bredd, hojd, valj }: { bredd: number; hojd?: number; valj: (x: Tillfalle) => void }) {
  const { fontScale } = useWindowDimensions();
  /* Med stor text får varje namn en egen rad. */
  const smal = fontScale > 1.4 ? bredd : (bredd - GLIPA) / 2;
  const rad = (hojd ?? Math.max(128, Math.min(260, bredd * 0.33))) * Math.max(1, fontScale * 0.8);
  return (
    <View style={stil.platser}>
      {tillfallen.map((x, i) => <Plats key={x} x={x} bredd={i ? smal : bredd} hojd={i || hojd ? rad : Math.max(rad, (bredd * 9) / 16)} valj={valj} />)}
    </View>
  );
}

/** Samma foton på en rad, för den som redan är på väg till skorna. */
export function Tillfallsrad({ valj }: { valj: (x: Tillfalle) => void }) {
  const { fontScale } = useWindowDimensions();
  const skala = Math.min(Math.max(1, fontScale), 1.6);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={stil.rulle} contentContainerStyle={stil.rad}>
      {tillfallen.map((x) => <Plats key={x} x={x} bredd={172 * skala} hojd={116 * skala} valj={valj} />)}
    </ScrollView>
  );
}

function Plats({ x, bredd, hojd, valj }: { x: Tillfalle; bredd: number; hojd: number; valj: (x: Tillfalle) => void }) {
  const [foto, punkt] = foton[x];
  return (
    <Tryck ner={0.985} accessibilityLabel={t(`meny.tillfalle.${x}.namn`)} onPress={() => valj(x)} style={[stil.plats, { width: bredd, minHeight: hojd }]}>
      <Bild source={foto} contentPosition={punkten(punkt)} style={StyleSheet.absoluteFill} accessible={false} />
      <View style={stil.morker} />
      <Text sort="stark" style={stil.namn}>{t(`meny.tillfalle.${x}.namn`)}</Text>
    </Tryck>
  );
}

const stil = StyleSheet.create({
  platser: { flexDirection: "row", flexWrap: "wrap", gap: GLIPA },
  rulle: { flexGrow: 0, marginHorizontal: -SIDA },
  rad: { paddingHorizontal: SIDA, gap: GLIPA },
  plats: { justifyContent: "flex-end", overflow: "hidden" },
  /* Mörkret finns bara för att namnet ska gå att läsa. */
  morker: { ...StyleSheet.absoluteFill, backgroundImage: "linear-gradient(rgba(5, 15, 51, 0) 40%, rgba(5, 15, 51, 0.74))" },
  namn: { color: "#FFFFFF", fontFamily: appsnitt.rubrik, paddingLeft: 14, paddingRight: 6, paddingBottom: 12 },
});
