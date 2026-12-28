import { sorterI, vaggplatser, type Kategori, type Sko } from "@kardua/shopify";
import { ScrollView, StyleSheet, View } from "react-native";
import { scener } from "@/lib/bilder";
import { kannVal } from "@/lib/kann";
import { t } from "@/lib/texter";
import { Bild } from "./Bild";
import { SIDA } from "./Skarm";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/** Hyllkanten är 2,8 procent av väggens bredd. Namnen står mitt på den, som i en skobutik. */
const KANT = 0.028;

/** Hela utbudet på en vägg, som man drar i sidled. Skärmläsaren får sorterna i raden under sökrutan i stället för två gånger. */
export function Skovagg({ skor, bredd, valj }: { skor: readonly Sko[]; bredd: number; valj: (val: { sort: Kategori; gummi: boolean }) => void }) {
  const finns = sorterI(skor);
  const b = Math.max(bredd, 860);
  const h = (b * 9) / 16;
  return (
    <View style={stil.scen}>
      <View style={stil.ord}>
        <Text sort="rubrik" accessibilityRole="header">{t("start.skovaggen.rubrik", { antal: finns.length })}</Text>
        <Text>{t("start.skovaggen.text")}</Text>
      </View>
      {/* Börja vid skorna och inte vid den tomma väggen bredvid. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentOffset={{ x: b > bredd ? b * 0.1 : 0, y: 0 }}>
        <View style={{ width: b, height: h }}>
          <Bild source={scener.skovagg} style={StyleSheet.absoluteFill} accessibilityLabel={t("start.skovaggen.alt")} />
          {vaggplatser.filter((p) => finns.includes(p.sort) && (!p.gummi || skor.some((s) => s.material.ovandel === "gummi"))).map((p) => (
            <Tryck key={p.sort + p.gummi} ner={0.985} accessible={false} onPress={() => { kannVal(); valj({ sort: p.sort, gummi: p.gummi }); }} style={[stil.plats, { left: `${p.x}%`, top: `${p.y}%`, width: `${p.b}%`, height: `${p.h}%` }]}>
              <View style={{ height: b * KANT, justifyContent: "center" }}>
                <Text sort="knapp" numberOfLines={1} maxFontSizeMultiplier={1.15} style={stil.namn}>{p.gummi ? t("start.skovaggen.gummistovlar") : t(`kategori.${p.sort}`)}</Text>
              </View>
            </Tryck>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const stil = StyleSheet.create({
  scen: { paddingTop: 36, gap: 20 },
  ord: { paddingHorizontal: SIDA, gap: 8 },
  plats: { position: "absolute", justifyContent: "flex-end", alignItems: "center" },
  /* Väggen är ljus även när telefonen är i mörkt läge, så namnet är alltid mörkt. */
  namn: { color: "#0B1330", fontSize: 15, lineHeight: 19 },
});
