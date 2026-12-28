import { StyleSheet, useWindowDimensions, View } from "react-native";
import { senasteDagar, somDatum } from "@/lib/datum";
import { visaDagnamn, visaKortDag } from "@/lib/form";
import { kannVal } from "@/lib/kann";
import { angraTaPa, taPa, type Hyllsko } from "@/lib/kund";
import { rada, t } from "@/lib/texter";
import { Hyllbild } from "./Hyllbild";
import { useLjus } from "./Ljus";
import { SIDA } from "./Skarm";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

const LUFT = 4;

/** De senaste två veckorna, med skorna man hade. En dag man glömt går att fylla i, och en felaktig går att ta bort. */
export function Dagar({ sko, hylla }: { sko: Hyllsko; hylla: readonly Hyllsko[] }) {
  const ljus = useLjus();
  const { width, fontScale } = useWindowDimensions();
  const iRad = fontScale > 1.3 ? 4 : 7;
  const b = (width - SIDA * 2 - LUFT * (iRad - 1)) / iRad - 8;
  const dagar = senasteDagar(14);
  const idag = dagar.at(-1);
  const rader = Array.from({ length: Math.ceil(dagar.length / iRad) }, (_, i) => dagar.slice(i * iRad, i * iRad + iRad));
  return (
    <View style={{ gap: 10 }}>
      <Text sort="stark" accessibilityRole="header">{t("hyllan.dagar")}</Text>
      <View style={{ gap: LUFT }}>
        {rader.map((rad) => (
          <View key={rad[0]} style={stil.rad}>
            {rad.map((d) => {
              const buren = sko.burna.includes(d);
              const datum = somDatum(d);
              const andra = hylla.filter((s) => s.id !== sko.id && s.burna.includes(d));
              /* Den här skon först och helt synlig. De andra paren från samma dag ligger svagare. */
              const visas = buren ? sko : andra[0];
              return (
                <Tryck
                  key={d}
                  hitSlop={LUFT / 2}
                  accessibilityLabel={`${t(buren ? "hyllan.dagBuren" : "hyllan.dagInte", { dag: visaKortDag(datum) })}${andra.length ? `. ${t("hyllan.dagAndra", { namn: rada(andra.map((s) => s.namn)) })}` : ""}`}
                  accessibilityState={{ selected: buren }}
                  aria-pressed={buren}
                  onPress={() => { kannVal(); (buren ? angraTaPa : taPa)(sko.id, d); }}
                  style={[stil.dag, { borderColor: buren ? ljus.text : ljus.kant, borderWidth: buren ? 3 : 1, padding: buren ? 0 : 2 }]}
                >
                  <Text sort="liten" farg={buren || d === idag ? "text" : "tyst"} style={stil.namn}>{visaDagnamn(datum)}</Text>
                  <Text sort="stark">{datum.getDate()}</Text>
                  <View style={[stil.haft, !buren && stil.annan]}>{visas && <Hyllbild sko={visas} bredd={b} hojd={24} />}</View>
                </Tryck>
              );
            })}
            {/* Sista raden kan vara kort. Rutorna ska ändå vara lika breda. */}
            {Array.from({ length: iRad - rad.length }, (_, i) => <View key={i} style={stil.fyll} />)}
          </View>
        ))}
      </View>
      <Text sort="liten" farg="tyst">{t("hyllan.dagarHjalp")}</Text>
    </View>
  );
}

const stil = StyleSheet.create({
  rad: { flexDirection: "row", gap: LUFT },
  dag: { flex: 1, minHeight: 84, alignItems: "center", justifyContent: "center", borderRadius: 6 },
  haft: { height: 26, justifyContent: "flex-end" },
  annan: { opacity: 0.45 },
  fyll: { flex: 1 },
  namn: { fontSize: 13, lineHeight: 17 },
});
