import type { Foto } from "@kardua/shopify";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { sprak, t } from "@/lib/texter";
import { SIDA } from "./Skarm";
import { Fotoruta } from "./Skobild";
import { Text } from "./Text";

const MELLAN = 4;

/** Skon på nära håll, en bild i taget. Nästa bild tittar fram i kanten, så att man ser att raden går att dra. */
export function Narbilder({ namn, foton }: { namn: string; foton: readonly Foto[] }) {
  const { width } = useWindowDimensions();
  const b = Math.min(Math.round(width * 0.84), 520);
  if (!foton.length) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={b + MELLAN}
      snapToAlignment="start"
      accessibilityLabel={t("produkt.nara", { namn })}
      contentContainerStyle={stil.rad}
    >
      {foton.map((n) => (
        <View key={n.src} style={{ width: b }}>
          <Fotoruta vag={n.src} vitt={n.vitt} motiv={n.motiv} bredd={b} />
          {n.text[sprak] !== "" && <Text sort="liten" farg="tyst" style={stil.text}>{n.text[sprak]}</Text>}
        </View>
      ))}
    </ScrollView>
  );
}

const stil = StyleSheet.create({
  rad: { gap: MELLAN },
  text: { paddingLeft: SIDA, paddingRight: 8, paddingTop: 12 },
});
