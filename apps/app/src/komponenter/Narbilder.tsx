import type { Sko } from "@kardua/shopify";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { bild } from "@/lib/bilder";
import { sprak, t } from "@/lib/texter";
import { Bild } from "./Bild";
import { SIDA } from "./Skarm";
import { Text } from "./Text";

const MELLAN = 4;

/** Skon på nära håll, en bild i taget. Nästa bild tittar fram i kanten, så att man ser att raden går att dra. */
export function Narbilder({ sko }: { sko: Sko }) {
  const { width } = useWindowDimensions();
  const b = Math.min(Math.round(width * 0.84), 520);
  const bilder = sko.bilder.nara.flatMap((n) => { const source = bild(n.src, b); return source ? [{ source, text: n.text[sprak] }] : []; });
  if (bilder.length < 2) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={b + MELLAN}
      snapToAlignment="start"
      accessibilityLabel={t("produkt.nara", { namn: sko.namn })}
      contentContainerStyle={stil.rad}
    >
      {bilder.map((n) => (
        <View key={n.text} style={{ width: b }}>
          <Bild source={n.source} style={{ width: b, height: b }} accessible={false} />
          <Text sort="liten" farg="tyst" style={stil.text}>{n.text}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const stil = StyleSheet.create({
  rad: { gap: MELLAN },
  text: { paddingLeft: SIDA, paddingRight: 8, paddingTop: 12 },
});
