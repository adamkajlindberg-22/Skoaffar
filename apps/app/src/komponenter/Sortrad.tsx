import { sortbild, type Kategori } from "@kardua/shopify";
import { useEffect, useRef } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { bild } from "@/lib/bilder";
import { kannVal } from "@/lib/kann";
import { t } from "@/lib/texter";
import { Bild } from "./Bild";
import { useLjus } from "./Ljus";
import { SIDA } from "./Skarm";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/** Alla sorter med en sko var, på samma golv och i samma skala. Ett tryck till på den valda visar alla igen. */
export function Sortrad({ sorter, vald, valj }: { sorter: readonly Kategori[]; vald: Kategori | null; valj: (k: Kategori | null) => void }) {
  const ljus = useLjus();
  const { width } = useWindowDimensions();
  const lugnt = useReducedMotion();
  const rad = useRef<ScrollViewInstance>(null);
  const platser = useRef(new Map<Kategori, { x: number; b: number }>());
  /* Kommer valet från skoväggen kan sorten ligga utanför skärmen. Den ska synas. */
  useEffect(() => {
    const p = vald && platser.current.get(vald);
    rad.current?.scrollTo({ x: p ? Math.max(0, p.x + p.b / 2 - width / 2) : 0, animated: !lugnt });
  }, [vald, width, lugnt]);
  return (
    <ScrollView ref={rad} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={stil.rulle} contentContainerStyle={stil.rad} accessibilityRole="radiogroup" accessibilityLabel={t("sokning.sorter")}>
      <Sort namn={t("butik.alla")} vald={vald === null} farg={ljus.snore} gor={() => valj(null)} />
      {sorter.map((k) => <Sort key={k} namn={t(`kategori.${k}`)} fri={`/bilder/${sortbild[k]}-fri.webp`} vald={vald === k} farg={ljus.snore} gor={() => valj(vald === k ? null : k)} plats={(x, b) => platser.current.set(k, { x, b })} />)}
    </ScrollView>
  );
}

function Sort({ namn, fri, vald, farg, gor, plats }: { namn: string; fri?: string; vald: boolean; farg: string; gor: () => void; plats?: (x: number, b: number) => void }) {
  return (
    <Tryck onLayout={(e) => plats?.(e.nativeEvent.layout.x, e.nativeEvent.layout.width)} accessibilityRole="radio" accessibilityState={{ checked: vald }} aria-checked={vald} accessibilityLabel={namn} onPress={() => { if (!vald) kannVal(); gor(); }} style={[stil.sort, fri ? stil.bred : null]}>
      {fri && <Bild source={bild(fri)} contentFit="contain" contentPosition="bottom" style={stil.bild} accessible={false} />}
      <Text sort={vald ? "knapp" : "liten"} numberOfLines={1} maxFontSizeMultiplier={1.3}>{namn}</Text>
      <View style={[stil.streck, vald && { backgroundColor: farg }]} />
    </Tryck>
  );
}

const stil = StyleSheet.create({
  rulle: { flexGrow: 0, marginHorizontal: -SIDA },
  rad: { paddingHorizontal: SIDA, gap: 10, alignItems: "flex-end" },
  sort: { minWidth: 44, minHeight: 48, justifyContent: "flex-end", alignItems: "center", gap: 6 },
  bred: { minWidth: 98 },
  bild: { width: 96, height: 54 },
  streck: { alignSelf: "stretch", height: 3 },
});
