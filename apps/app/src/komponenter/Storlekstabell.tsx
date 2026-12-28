import { iCentimeter, langstaFoten, type Fotpar } from "@kardua/passform";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { storleksrader } from "@/lib/fotmatt";
import { skrivTal, t } from "@/lib/texter";
import { useLjus } from "./Ljus";
import { Text } from "./Text";

const lander = ["eu", "uk", "usHerr", "usDam"] as const;

/** Ungefärlig storlek per sort, även som den skrivs i andra länder. Varje rad läses upp i ett svep. */
export function Storlekstabell({ par }: { par: Fotpar }) {
  const ljus = useLjus();
  const { width, fontScale } = useWindowDimensions();
  /* Med stor text får kolumnerna inte plats bredvid varandra. Då står namnet på egen rad. */
  const smal = fontScale > 1.15 || width < 360;
  const tal = (n: number | null) => (n === null ? t("fotpasset.ingen") : skrivTal(n));
  const rad = [stil.rad, { borderTopColor: ljus.kant }];
  return (
    <View style={{ gap: 10 }}>
      <Text sort="mellan">{t("fotpasset.storlekar")}</Text>
      <View>
        <View style={stil.rad} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden>
          {!smal && <View style={stil.namn} />}
          {lander.map((l) => <Text key={l} sort="liten" farg="tyst" style={l.startsWith("us") ? stil.us : stil.tal}>{t(`fotpasset.${l}`)}</Text>)}
        </View>
        {storleksrader(par).map((r) => (
          <View key={r.typ} accessible accessibilityLabel={`${t(`skotyp.${r.typ}`)}: ${r.eu === null ? t("fotpasset.ingen") : lander.map((l) => `${t(`fotpasset.${l}`)} ${tal(r[l])}`).join(", ")}`} style={smal ? [stil.under, { borderTopColor: ljus.kant }] : rad}>
            <Text style={smal ? undefined : stil.namn}>{t(`skotyp.${r.typ}`)}</Text>
            {r.eu === null
              ? <Text farg="tyst" style={smal ? undefined : stil.vaxer}>{t("fotpasset.ingen")}</Text>
              : <View style={smal ? stil.siffror : [stil.siffror, stil.vaxer]}>{lander.map((l) => <Text key={l} sort={l === "eu" ? "stark" : "brod"} style={l.startsWith("us") ? stil.us : stil.tal}>{tal(r[l])}</Text>)}</View>}
          </View>
        ))}
      </View>
      <Text sort="liten" farg="tyst">{t("fotpasset.cm", { cm: skrivTal(iCentimeter(langstaFoten(par).fot.langd)) })} {t("fotpasset.storlekarText")}</Text>
    </View>
  );
}

const stil = StyleSheet.create({
  rad: { flexDirection: "row", alignItems: "baseline", paddingVertical: 10, borderTopWidth: 1, borderTopColor: "transparent" },
  under: { paddingVertical: 10, borderTopWidth: 1, gap: 2 },
  namn: { width: 116 },
  siffror: { flexDirection: "row" },
  vaxer: { flex: 1 },
  tal: { flex: 0.8 },
  us: { flex: 1.25 },
});
