import { utanLast, type Sko } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { bild } from "@/lib/bilder";
import { visaPris } from "@/lib/form";
import { useFotpass } from "@/lib/kund";
import { basta, harMatt, slutsaldFor } from "@/lib/passa";
import { skrivTal, sprak, t } from "@/lib/texter";
import { DeladBild } from "./DeladBild";
import { SIDA } from "./Skarm";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/** Hur den bästa storleken sitter, i text. Utan fotpass finns inget att säga, mer än när måtten saknas. */
export function useSittrad(sko: Sko): { text: string; sitter: boolean } | null {
  const pass = useFotpass();
  if (!harMatt(sko)) return { text: t("passning.saknas"), sitter: false };
  if (!pass) return null;
  const slut = slutsaldFor(sko, pass.par);
  if (slut) return { text: t("passning.sitterSlut", { storlek: skrivTal(slut.eu) }), sitter: false };
  const b = basta(sko, pass.par);
  return b ? { text: t(`passning.${b.passning}`, { storlek: skrivTal(b.storlek.eu) }), sitter: b.passning === "sitter" } : { text: t("passning.ingenSitter"), sitter: false };
}

/** Kortet visar bild, namn, pris och hur den bästa storleken sitter. Den som inte har mätt fötterna ser vad det är för sko. */
export const Skokort = memo(function Skokort({ sko, bredd, plats = "hel" }: { sko: Sko; bredd: number; plats?: "hel" | "vanster" | "hoger" }) {
  const router = useRouter();
  const rad = useSittrad(sko);
  const pris = visaPris(sko.pris);
  /* I två spalter står priset intill sitt eget namn. Ute i kanten hade det sett ut att höra till skon bredvid. */
  const halvt = plats !== "hel";
  return (
    <Tryck
      ner={0.985}
      accessibilityRole="link"
      accessibilityLabel={[sko.namn, pris, sko.forePris && visaPris(sko.forePris), rad?.text, sko.alt[sprak]].filter(Boolean).join(". ")}
      onPress={() => router.push({ pathname: "/sko/[handle]", params: { handle: sko.handle } })}
      style={{ width: bredd }}
    >
      <DeladBild handle={sko.handle} source={bild(sko.bilder.kort, bredd)} style={{ width: bredd, height: bredd }} accessible={false} />
      <View style={[stil.text, plats === "vanster" && { paddingRight: 8 }, plats === "hoger" && { paddingLeft: 12 }]}>
        <View style={[stil.rad, halvt && stil.intill]}>
          <Text sort="stark">{sko.namn}</Text>
          <View style={stil.pris}>
            {sko.forePris && <Text farg="tyst" style={stil.struken}>{visaPris(sko.forePris)}</Text>}
            <Text farg={halvt ? "tyst" : "text"}>{pris}</Text>
          </View>
        </View>
        <Text sort={rad?.sitter ? "knapp" : "liten"} farg={rad?.sitter ? "lank" : "tyst"}>{rad?.text ?? utanLast(sko.rubrik[sprak])}</Text>
      </View>
    </Tryck>
  );
});

const stil = StyleSheet.create({
  text: { paddingHorizontal: SIDA, paddingTop: 12, paddingBottom: 28, gap: 3 },
  rad: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 10 },
  intill: { justifyContent: "flex-start" },
  pris: { flexDirection: "row", gap: 8 },
  struken: { textDecorationLine: "line-through" },
});
