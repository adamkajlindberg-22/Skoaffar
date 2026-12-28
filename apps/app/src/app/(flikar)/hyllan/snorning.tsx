import type { Snorningsnamn } from "@kardua/passform";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { Sedan } from "@/komponenter/Sedan";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Snorbild } from "@/komponenter/Snorbild";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Tryck } from "@/komponenter/Tryck";
import { Val } from "@/komponenter/Val";
import { kannVal } from "@/lib/kann";
import { antalSteg, arSnorning, ordning } from "@/lib/snorning";
import { t, tfri } from "@/lib/texter";

/** Så länge visas varje steg när snörningen spelas upp. Texten ska hinna läsas. */
const TAKT = 1600;

/** Snörningen. Säg var skon känns fel, så visas den omsnörd, ett steg i taget. */
export default function Snorning() {
  const router = useRouter();
  const ljus = useLjus();
  const { var: fran } = useLocalSearchParams<{ var?: string }>();
  const [namn, sattNamn] = useState<Snorningsnamn>(arSnorning(fran) ? fran : "halen");
  const alla = antalSteg(namn);
  const [steg, sattSteg] = useState(alla);
  const [spelar, sattSpelar] = useState(false);

  useEffect(() => {
    if (!spelar) return;
    if (steg >= alla) return sattSpelar(false);
    const klocka = setTimeout(() => sattSteg(steg + 1), TAKT);
    return () => clearTimeout(klocka);
  }, [spelar, steg, alla]);

  const valj = (n: Snorningsnamn) => { if (n !== namn) kannVal(); sattSpelar(false); sattNamn(n); sattSteg(antalSteg(n)); };
  const visa = (n: number) => { kannVal(); sattSpelar(false); sattSteg(n); };

  return (
    <Skarm stannar={2}>
      <Topprad />
      <View style={stil.topp}>
        <Text sort="rubrik">{t("snorningen.rubrik")}</Text>
        <View style={stil.grupp}>
          <Text sort="stark">{t("snorningen.fraga")}</Text>
          <Val etikett={t("snorningen.fraga")} val={ordning.map((n) => [n, t(`snorningen.val.${n}`)] as const)} valda={[namn]} valj={valj} />
        </View>
      </View>
      <Snorbild namn={namn} steg={steg} alt={t("snorningen.bild", { namn: t(`snorningen.satt.${namn}.namn`) })} />
      <View style={stil.del}>
        <View style={{ gap: 6 }} accessibilityLiveRegion="polite">
          <Text sort="mellan">{t(`snorningen.satt.${namn}.namn`)}</Text>
          <Text>{t(`snorningen.satt.${namn}.varfor`)}</Text>
        </View>
        <View>
          {Array.from({ length: alla }, (_, i) => i + 1).map((n) => {
            const nu = n === steg;
            const text = tfri(`snorningen.satt.${namn}.${n}`);
            return (
              <Tryck key={n} ner={0.985} accessibilityLabel={`${t("snorningen.steg", { nr: n })}. ${text}`} accessibilityState={{ selected: nu }} aria-current={nu ? "step" : undefined} onPress={() => visa(n)} style={[stil.steg, { borderTopColor: ljus.kant }]}>
                <Text sort="mellan" accessibilityRole="none" farg={nu ? "lank" : "tyst"} style={stil.siffra}>{n}</Text>
                <Text farg={nu ? "text" : "tyst"} style={stil.vaxer}>{text}</Text>
              </Tryck>
            );
          })}
        </View>
        <Knapp sort="ram" onPress={() => { sattSteg(1); sattSpelar(true); }}>{t("snorningen.spela")}</Knapp>
        <Text farg="tyst">{t("snorningen.vansterfot")}</Text>
        <View>
          <Text>{t("snorningen.arlig")}</Text>
          <Knapp sort="text" lank onPress={() => router.push("/fotpass")}>{t("snorningen.mat")}</Knapp>
        </View>
      </View>
      <Sedan fran="snorningen" utanFoto />
    </Skarm>
  );
}

const stil = StyleSheet.create({
  topp: { paddingHorizontal: SIDA, gap: 18, paddingBottom: 20 },
  grupp: { gap: 10 },
  del: { paddingHorizontal: SIDA, paddingTop: 22, gap: 20 },
  steg: { flexDirection: "row", gap: 14, paddingVertical: 14, minHeight: 56, borderTopWidth: 1 },
  siffra: { width: 24 },
  vaxer: { flex: 1 },
});
