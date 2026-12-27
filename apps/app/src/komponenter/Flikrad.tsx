import { ikoner } from "@kardua/design";
import { usePathname } from "expo-router";
import type { TabListProps, TabTriggerSlotProps } from "expo-router/ui";
import type { Ref } from "react";
import { StyleSheet, useWindowDimensions, View, type ViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { t } from "@/lib/texter";
import { Ljus, useLjus } from "./Ljus";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

export const flikar = [
  { namn: "index", vag: "/", ikon: ikoner.sko, text: t("flikar.skor") },
  { namn: "rontgen", vag: "/rontgen", ikon: ikoner.rontgen, text: t("flikar.rontgen") },
  { namn: "studion", vag: "/studion", ikon: ikoner.studio, text: t("flikar.studion") },
  { namn: "hyllan", vag: "/hyllan", ikon: ikoner.hylla, text: t("flikar.hyllan") },
  { namn: "fraga", vag: "/fraga", ikon: ikoner.fraga, text: t("flikar.fraga") },
] as const;

export function Flik({ ikon, text, isFocused = false, ref, href: _, style: __, ...rest }: TabTriggerSlotProps & { ikon: string; text: string }) {
  const ljus = useLjus();
  const farg = isFocused ? ljus.lank : ljus.text;
  /* Fem ord ska få plats på en rad. Den som har större text än så håller kvar fingret och får fliken förstorad. */
  const tak = Math.min(1.3, useWindowDimensions().width / 300);
  return (
    <Tryck {...rest} ref={ref as Ref<ViewInstance>} ner={0.94} accessibilityRole="tab" accessibilityState={{ selected: isFocused }} aria-selected={isFocused} accessibilityLabel={text} accessibilityShowsLargeContentViewer accessibilityLargeContentTitle={text} style={stil.flik}>
      <Svg width={26} height={26} viewBox="0 0 24 24"><Path d={ikon} fill="none" stroke={farg} strokeWidth={isFocused ? 2.2 : 1.6} strokeLinecap="round" strokeLinejoin="round" /></Svg>
      <Text sort="knapp" maxFontSizeMultiplier={tak} numberOfLines={1} style={[stil.text, { color: farg }]}>{text}</Text>
      {/* Strecket gör den valda fliken synlig även för den som inte ser skillnad på färgerna. */}
      <View style={[stil.streck, { backgroundColor: isFocused ? farg : "transparent" }]} />
    </Tryck>
  );
}

/** Flikraden. Byter färg med ljuset men glider aldrig: flikarna ligger bredvid varandra, inte efter varandra. */
export function Flikrad(props: TabListProps) {
  return <Ljus namn={usePathname().startsWith("/rontgen") ? "rontgen" : "dag"}><Rad {...props} /></Ljus>;
}

function Rad({ style: _, ...rest }: TabListProps) {
  const ljus = useLjus();
  const kant = useSafeAreaInsets();
  return <View {...rest} accessibilityRole="tablist" accessibilityLabel={t("flikar.namn")} style={[stil.rad, { paddingBottom: Math.max(kant.bottom, 8), backgroundColor: ljus.botten, borderTopColor: ljus.kant }]} />;
}

const stil = StyleSheet.create({
  rad: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  flik: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 58, paddingTop: 8, gap: 2 },
  text: { fontSize: 14, lineHeight: 18, letterSpacing: -0.1 },
  streck: { position: "absolute", top: 0, width: 28, height: 3 },
});
