import { langstaFoten, matfel } from "@kardua/passform";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Alert, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { Matning } from "@/komponenter/Matning";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Rosett } from "@/komponenter/Snore";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { scener } from "@/lib/bilder";
import { taBortFotpass, useFotpass } from "@/lib/kund";
import { kannKlart } from "@/lib/kann";
import { sitter } from "@/lib/passa";
import { useSkor } from "@/lib/skor";
import { t } from "@/lib/texter";

type Steg = 1 | 2 | 3;

export default function Fotpass() {
  const router = useRouter();
  const pass = useFotpass();
  /* Den som kom från en sko vill tillbaka till just den. */
  const { fran } = useLocalSearchParams<{ fran?: "skon" }>();
  const rulle = useRef<ScrollViewInstance>(null);
  const [steg, sattSteg] = useState<Steg>(1);
  const ga = (s: Steg) => { sattSteg(s); rulle.current?.scrollTo({ y: 0, animated: false }); };
  const klart = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <Skarm ref={rulle} utanFlikar key={steg} fot={steg === 1 ? <Knapp onPress={() => ga(2)}>{t("fotpasset.borja")}</Knapp> : undefined}>
      <Topprad tillbaka={steg === 2 ? () => ga(1) : undefined}><Text sort="liten" farg="tyst">{t("fotpasset.steg", { nu: steg })}</Text></Topprad>
      {steg === 1 && <Forbered />}
      {steg === 2 && <Matning klart={() => { kannKlart(); ga(3); }} />}
      {steg === 3 && pass && <Resultat klart={klart} text={t(fran ? "app.fotpass.tillSkon" : "fotpasset.seSkor")} om={() => ga(2)} />}
    </Skarm>
  );
}

function Forbered() {
  const pass = useFotpass();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const ljus = useLjus();
  const taBort = () => {
    const bort = () => { taBortFotpass(); router.back(); };
    if (process.env.EXPO_OS === "web") return bort();
    Alert.alert(t("app.fotpass.taBortFraga"), undefined, [{ text: t("gemensamt.avbryt"), style: "cancel" }, { text: t("gemensamt.taBort"), style: "destructive", onPress: bort }]);
  };
  return (
    <>
      <View style={stil.del}>
        <Text sort="rubrik">{t("fotpasset.rubrik")}</Text>
        <Text sort="ingress">{t("fotpasset.ingress")}</Text>
      </View>
      <Bild source={scener.fotpass} style={{ width, height: width * 0.72, marginVertical: 24 }} accessible={false} />
      <View style={[stil.del, { gap: 0 }]}>
        {(["papper", "streck", "linjal"] as const).map((g, i) => (
          <View key={g} accessible style={[stil.gor, { borderTopColor: ljus.kant }]}>
            <Text sort="mellan" accessibilityRole="none" style={stil.siffra}>{i + 1}</Text>
            <Text style={stil.vaxer}>{t(`fotpasset.gor.${g}`)}</Text>
          </View>
        ))}
      </View>
      {pass && <View style={stil.del}><Knapp sort="text" farg="fel" onPress={taBort}>{t("app.fotpass.taBort")}</Knapp></View>}
    </>
  );
}

function Resultat({ klart, text, om }: { klart: () => void; text: string; om: () => void }) {
  const pass = useFotpass()!;
  const skor = useSkor();
  const ljus = useLjus();
  const { sida, skillnad, inlagg } = langstaFoten(pass.par);
  const antal = skor.filter((s) => sitter(s, pass.par)).length;
  return (
    <View style={stil.del}>
      <Rosett />
      <Text sort="rubrik">{t("app.fotpass.klart")}</Text>
      <View style={stil.matt}>
        {([["vanster", pass.par.vanster], ["hoger", pass.par.hoger]] as const).map(([s, fot]) => (
          <View key={s} accessible style={[stil.fot, { borderTopColor: sida === s ? ljus.text : ljus.kant }]}>
            <Text sort="liten" farg="tyst">{t(`app.fotpass.${s}`)}</Text>
            <Text sort="rubrik" accessibilityRole="none">{t("gemensamt.mm", { tal: fot.langd })}</Text>
            {fot.bredd !== undefined && <Text>{t("fotpasset.breddVisad", { mm: fot.bredd })}</Text>}
          </View>
        ))}
      </View>
      <View style={{ gap: 8 }}>
        <Text>{t("fotpasset.sakert.linjal", { mm: matfel.linjal })} {sida === "lika" ? t("fotpasset.langst.lika") : t(`fotpasset.langst.${sida}`, { mm: skillnad })}</Text>
        {inlagg && sida !== "lika" && <Text>{t(`fotpasset.inlagg.${sida === "vanster" ? "hoger" : "vanster"}`)}</Text>}
        <Text sort="stark">{t("app.fotpass.antal", { antal, alla: skor.length })}</Text>
      </View>
      <Knapp onPress={klart}>{text}</Knapp>
      <Knapp sort="text" onPress={om}>{t("fotpasset.matOm")}</Knapp>
      <Text sort="liten" farg="tyst">{t("app.fotpass.sparas")}</Text>
    </View>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 18, paddingTop: 8 },
  gor: { flexDirection: "row", gap: 16, paddingVertical: 14, borderTopWidth: 1 },
  siffra: { width: 26 },
  vaxer: { flex: 1 },
  matt: { flexDirection: "row", flexWrap: "wrap", gap: 20 },
  fot: { flexGrow: 1, flexBasis: 140, borderTopWidth: 2, paddingTop: 10, gap: 2 },
});
