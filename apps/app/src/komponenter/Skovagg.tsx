import { appsnitt } from "@kardua/design";
import { vaggplatser, vaggplatserHog, type Kategori, type paVaggen } from "@kardua/shopify";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { scener } from "@/lib/bilder";
import { kannVal } from "@/lib/kann";
import { t } from "@/lib/texter";
import { vaggen } from "@/lib/vaggen";
import { Bild } from "./Bild";
import { SIDA } from "./Skarm";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/** Hela utbudet på en vägg, så bred som skärmen. Telefonen får den stående väggen, där alla sorter syns på en gång. */
export function Skovagg({ vagg, bredd, valj }: { vagg: NonNullable<ReturnType<typeof paVaggen>>; bredd: number; valj: (val: { sort: Kategori; gummi: boolean }) => void }) {
  const { fontScale } = useWindowDimensions();
  const { hog, hojd, kant, namn } = vaggen(bredd, fontScale);
  return (
    <View style={stil.scen}>
      <View style={stil.ord}>
        <Text sort="rubrik" accessibilityRole="header">{t("start.skovaggen.rubrik")}</Text>
        <Text>{t(`start.skovaggen.${vagg.text}`)}</Text>
      </View>
      <View style={{ width: bredd, height: hojd }}>
        <Bild source={hog ? scener.skovaggHog : scener.skovagg} style={StyleSheet.absoluteFill} accessibilityLabel={t("start.skovaggen.alt")} />
        {vagg.platser(hog ? vaggplatserHog : vaggplatser).map((p) => (
          <Tryck key={p.sort + p.gummi} ner={0.985} onPress={() => { kannVal(); valj({ sort: p.sort, gummi: p.gummi }); }} style={[stil.plats, { left: `${p.x}%`, top: `${p.y}%`, width: `${p.b}%`, height: `${p.h}%` }]}>
            <View style={[stil.kant, { height: kant }]}>
              {/* Storleken är redan räknad efter kundens textstorlek, så långt den får plats på hyllkanten. */}
              <Text sort="knapp" numberOfLines={1} allowFontScaling={false} style={[stil.namn, { fontSize: namn, lineHeight: namn * 1.25 }]}>{p.gummi ? t("start.skovaggen.gummistovlar") : t(`kategori.${p.sort}`)}</Text>
            </View>
          </Tryck>
        ))}
      </View>
    </View>
  );
}

const stil = StyleSheet.create({
  scen: { paddingTop: 36, gap: 20 },
  ord: { paddingHorizontal: SIDA, gap: 8 },
  plats: { position: "absolute", justifyContent: "flex-end", alignItems: "center" },
  kant: { justifyContent: "center" },
  /* Väggen är ljus även när telefonen är i mörkt läge, så namnet är alltid mörkt. */
  namn: { color: "#0B1330", fontFamily: appsnitt.hylla },
});
