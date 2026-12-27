import type { Sko } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { bild } from "@/lib/bilder";
import { visaPris } from "@/lib/form";
import { useFotpass } from "@/lib/kund";
import { basta, domaBredd, harMatt } from "@/lib/passa";
import { skrivTal, sprak, t } from "@/lib/texter";
import { DeladBild } from "./DeladBild";
import { SIDA } from "./Skarm";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/** Vilken storlek som sitter, i text. Utan fotpass finns inget att säga, mer än när måtten saknas. */
export function useSittrad(sko: Sko): { text: string; sitter: boolean; smal?: string } | null {
  const pass = useFotpass();
  if (!harMatt(sko)) return { text: t("passning.saknas"), sitter: false };
  if (!pass) return null;
  const b = basta(sko, pass.par);
  if (b?.passning !== "sitter") return { text: t("passning.ingenSitter"), sitter: false };
  /* Längden avgör storleken. En för smal sko ska ändå synas redan i listan, och inte först när den är köpt. */
  const smal = domaBredd(sko, b.storlek, pass.par) === "smal" ? t("passning.bredd_smal") : undefined;
  return { text: t("passning.sitter", { storlek: skrivTal(b.storlek.eu) }), sitter: true, smal };
}

/** Kortet visar bild, namn, pris och vilken storlek som sitter. Inget annat. */
export const Skokort = memo(function Skokort({ sko, bredd, plats = "hel" }: { sko: Sko; bredd: number; plats?: "hel" | "vanster" | "hoger" }) {
  const router = useRouter();
  const rad = useSittrad(sko);
  const pris = visaPris(sko.pris);
  return (
    <Tryck
      ner={0.985}
      accessibilityRole="link"
      accessibilityLabel={[sko.namn, pris, sko.forePris && visaPris(sko.forePris), rad?.text, rad?.smal, sko.alt[sprak]].filter(Boolean).join(". ")}
      onPress={() => router.push({ pathname: "/sko/[handle]", params: { handle: sko.handle } })}
      style={{ width: bredd }}
    >
      <DeladBild handle={sko.handle} source={bild(sko.bilder.kort, bredd)} style={{ width: bredd, height: bredd }} accessible={false} />
      <View style={[stil.text, plats === "vanster" && { paddingRight: 8 }, plats === "hoger" && { paddingLeft: 12 }]}>
        <View style={stil.rad}>
          <Text sort="stark">{sko.namn}</Text>
          <View style={stil.pris}>
            {sko.forePris && <Text farg="tyst" style={stil.struken}>{visaPris(sko.forePris)}</Text>}
            <Text>{pris}</Text>
          </View>
        </View>
        {rad && <Text sort={rad.sitter ? "knapp" : "liten"} farg={rad.sitter ? "lank" : "tyst"}>{rad.text}</Text>}
        {rad?.smal && <Text sort="liten">{rad.smal}</Text>}
      </View>
    </Tryck>
  );
});

const stil = StyleSheet.create({
  text: { paddingHorizontal: SIDA, paddingTop: 12, paddingBottom: 28, gap: 3 },
  rad: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 10 },
  pris: { flexDirection: "row", gap: 8 },
  struken: { textDecorationLine: "line-through" },
});
