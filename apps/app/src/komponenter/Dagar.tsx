import { StyleSheet, useWindowDimensions, View } from "react-native";
import { senasteDagar, somDatum } from "@/lib/datum";
import { visaDagnamn, visaKortDag } from "@/lib/form";
import { kannVal } from "@/lib/kann";
import { angraTaPa, taPa, type Hyllsko } from "@/lib/kund";
import { t } from "@/lib/texter";
import { useLjus } from "./Ljus";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

const LUFT = 4;

/** De senaste två veckorna. En dag man glömt går att fylla i, och en felaktig går att ta bort. */
export function Dagar({ sko }: { sko: Hyllsko }) {
  const ljus = useLjus();
  const iRad = useWindowDimensions().fontScale > 1.3 ? 4 : 7;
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
              const farg = { color: buren ? ljus.botten : ljus.text };
              return (
                <Tryck
                  key={d}
                  hitSlop={LUFT / 2}
                  accessibilityLabel={t(buren ? "hyllan.dagBuren" : "hyllan.dagInte", { dag: visaKortDag(datum) })}
                  accessibilityState={{ selected: buren }}
                  aria-pressed={buren}
                  onPress={() => { kannVal(); (buren ? angraTaPa : taPa)(sko.id, d); }}
                  style={[stil.dag, { backgroundColor: buren ? ljus.text : ljus.yta, borderColor: d === idag ? ljus.text : "transparent" }]}
                >
                  <Text sort="liten" style={[stil.namn, farg]}>{visaDagnamn(datum)}</Text>
                  <Text sort="stark" style={farg}>{datum.getDate()}</Text>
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
  dag: { flex: 1, minHeight: 54, alignItems: "center", justifyContent: "center", borderWidth: 2, borderRadius: 6, paddingVertical: 4 },
  fyll: { flex: 1 },
  namn: { fontSize: 13, lineHeight: 17 },
});
