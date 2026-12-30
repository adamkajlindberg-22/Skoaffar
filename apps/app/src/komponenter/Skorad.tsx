import type { Sko } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { visaPris } from "@/lib/form";
import { t } from "@/lib/texter";
import { Skobild } from "./Skobild";
import { useSittrad } from "./Skokort";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/** En sko på rad: bilden till vänster, namn och pris, och en mening om varför. */
export function Skorad({ sko, varfor, saknar }: { sko: Sko; varfor: string; saknar?: string | null }) {
  const router = useRouter();
  const sitt = useSittrad(sko);
  return (
    <Tryck
      ner={0.985}
      accessibilityRole="link"
      accessibilityLabel={[sko.namn, visaPris(sko.pris), varfor, saknar, sitt?.text].filter(Boolean).join(". ")}
      onPress={() => router.push({ pathname: "/sko/[handle]", params: { handle: sko.handle } })}
      style={stil.rad}
    >
      <Skobild sko={sko} bredd={116} />
      <View style={stil.text}>
        <View style={stil.namn}>
          <Text sort="stark">{sko.namn}</Text>
          <Text sort="stark">{visaPris(sko.pris)}</Text>
        </View>
        <Text sort="liten">{varfor}</Text>
        {saknar && <Text sort="liten" farg="tyst">{saknar}</Text>}
        {sitt && <Text sort={sitt.sitter ? "knapp" : "liten"} farg={sitt.sitter ? "lank" : "tyst"}>{sitt.text}</Text>}
      </View>
    </Tryck>
  );
}

/** Utan träff: vägen vidare i en mening. */
export const Tomrad = ({ children }: { children?: string }) => <Text farg="tyst">{children ?? t("sokning.inga")}</Text>;

const stil = StyleSheet.create({
  rad: { flexDirection: "row", gap: 16, alignItems: "flex-start" },
  text: { flex: 1, minWidth: 0, gap: 3 },
  namn: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 10 },
});
