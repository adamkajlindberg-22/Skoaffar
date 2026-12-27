import { langstaFoten, matfel, tolkaMatt } from "@kardua/passform";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Alert, StyleSheet, useWindowDimensions, View, type ScrollViewInstance, type TextInputInstance } from "react-native";
import { Falt } from "@/komponenter/Falt";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { Mattbild } from "@/komponenter/Mattbild";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Rosett } from "@/komponenter/Snore";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { scener } from "@/lib/bilder";
import { sparaFotpass, taBortFotpass, useFotpass } from "@/lib/kund";
import { kannKlart } from "@/lib/kann";
import { sitter } from "@/lib/passa";
import { useSkor } from "@/lib/skor";
import { t } from "@/lib/texter";

type Steg = 1 | 2 | 3;
/** Skiljer fötterna mer än så är det nästan alltid ett mätfel. */
const STORSTA_SKILLNAD = 15;
const feltext = (s: ReturnType<typeof tolkaMatt>): string | null => (s.ok ? null : t(`fotpasset.fel.${s.fel}`));

export default function Fotpass() {
  const router = useRouter();
  const pass = useFotpass();
  const rulle = useRef<ScrollViewInstance>(null);
  const [steg, sattSteg] = useState<Steg>(1);
  const ga = (s: Steg) => { sattSteg(s); rulle.current?.scrollTo({ y: 0, animated: false }); };
  const klart = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <Skarm ref={rulle} utanFlikar key={steg}>
      <Topprad tillbaka={steg === 2 ? () => ga(1) : undefined}><Text sort="liten" farg="tyst">{t("fotpasset.steg", { nu: steg })}</Text></Topprad>
      {steg === 1 && <Forbered vidare={() => ga(2)} />}
      {steg === 2 && <Mat klart={() => { kannKlart(); ga(3); }} />}
      {steg === 3 && pass && <Resultat klart={klart} om={() => ga(2)} />}
    </Skarm>
  );
}

function Forbered({ vidare }: { vidare: () => void }) {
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
      <Image source={scener.fotpass} style={{ width, height: width * 0.72, marginVertical: 24 }} contentFit="cover" accessible={false} />
      <View style={[stil.del, { gap: 0 }]}>
        {(["papper", "streck", "linjal"] as const).map((g, i) => (
          <View key={g} accessible style={[stil.gor, { borderTopColor: ljus.kant }]}>
            <Text sort="mellan" accessibilityRole="none" style={stil.siffra}>{i + 1}</Text>
            <Text style={stil.vaxer}>{t(`fotpasset.gor.${g}`)}</Text>
          </View>
        ))}
      </View>
      <View style={[stil.del, stil.slut]}>
        <Knapp onPress={vidare}>{t("fotpasset.borja")}</Knapp>
        {pass && <Knapp sort="text" farg="fel" onPress={taBort}>{t("app.fotpass.taBort")}</Knapp>}
      </View>
    </>
  );
}

function Mat({ klart }: { klart: () => void }) {
  const { width, fontScale } = useWindowDimensions();
  const rad = fontScale <= 1.4;
  const pass = useFotpass();
  const hoger = useRef<TextInputInstance>(null);
  const [v, sattV] = useState(pass ? String(pass.par.vanster.langd) : "");
  const [h, sattH] = useState(pass ? String(pass.par.hoger.langd) : "");
  const [provat, sattProvat] = useState(false);
  const vs = tolkaMatt(v);
  const hs = tolkaMatt(h);
  const skillnad = vs.ok && hs.ok ? Math.abs(vs.mm - hs.mm) : 0;

  const spara = () => {
    sattProvat(true);
    if (!vs.ok || !hs.ok || skillnad > STORSTA_SKILLNAD) return;
    sparaFotpass({ vanster: { langd: vs.mm, fel: matfel.linjal }, hoger: { langd: hs.mm, fel: matfel.linjal }, metod: "linjal" });
    klart();
  };
  const falt = { keyboardType: "decimal-pad", inputMode: "decimal", enhet: "mm", maxLength: 5 } as const;
  return (
    <>
      <View style={stil.del}><Text sort="rubrik">{t("fotpasset.fraga.vanster")}</Text></View>
      <View style={{ marginVertical: 20 }}><Mattbild bredd={width} /></View>
      <View style={stil.del}>
        <Text>{t("app.fotpass.bada")}</Text>
        <View style={{ flexDirection: rad ? "row" : "column", gap: 20 }}>
          <Falt {...falt} style={rad && stil.falt} etikett={t("app.fotpass.vanster")} accessibilityLabel={t("fotpasset.falt.vanster")} value={v} onChangeText={sattV} fel={provat ? feltext(vs) : null} placeholder="264" returnKeyType="next" onSubmitEditing={() => hoger.current?.focus()} />
          <Falt {...falt} ref={hoger} style={rad && stil.falt} etikett={t("app.fotpass.hoger")} accessibilityLabel={t("fotpasset.falt.hoger")} value={h} onChangeText={sattH} fel={provat ? feltext(hs) : null} placeholder="267" returnKeyType="done" onSubmitEditing={spara} />
        </View>
        {provat && skillnad > STORSTA_SKILLNAD ? <Text farg="fel" accessibilityRole="alert">{t("fotpasset.fel.olika", { mm: skillnad })}</Text> : <Text sort="liten" farg="tyst">{t("fotpasset.hjalp")}</Text>}
        <Knapp onPress={spara}>{t("app.fotpass.se")}</Knapp>
        <Text sort="liten" farg="tyst">{t("app.fotpass.sparas")}</Text>
      </View>
    </>
  );
}

function Resultat({ klart, om }: { klart: () => void; om: () => void }) {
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
        {([["vanster", pass.par.vanster.langd], ["hoger", pass.par.hoger.langd]] as const).map(([s, mm]) => (
          <View key={s} accessible style={[stil.fot, { borderTopColor: sida === s ? ljus.text : ljus.kant }]}>
            <Text sort="liten" farg="tyst">{t(`app.fotpass.${s}`)}</Text>
            <Text sort="rubrik" accessibilityRole="none">{t("gemensamt.mm", { tal: mm })}</Text>
          </View>
        ))}
      </View>
      <View style={{ gap: 8 }}>
        <Text>{t("fotpasset.sakert.linjal", { mm: matfel.linjal })} {sida === "lika" ? t("fotpasset.langst.lika") : t(`fotpasset.langst.${sida}`, { mm: skillnad })}</Text>
        {inlagg && sida !== "lika" && <Text>{t(`fotpasset.inlagg.${sida === "vanster" ? "hoger" : "vanster"}`)}</Text>}
        <Text sort="stark">{t("app.fotpass.antal", { antal, alla: skor.length })}</Text>
      </View>
      <Knapp onPress={klart}>{t("fotpasset.seSkor")}</Knapp>
      <Knapp sort="text" onPress={om}>{t("fotpasset.matOm")}</Knapp>
      <Text sort="liten" farg="tyst">{t("app.fotpass.sparas")}</Text>
    </View>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 18, paddingTop: 8 },
  slut: { marginTop: "auto", paddingTop: 24 },
  gor: { flexDirection: "row", gap: 16, paddingVertical: 14, borderTopWidth: 1 },
  siffra: { width: 26 },
  vaxer: { flex: 1 },
  falt: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  matt: { flexDirection: "row", flexWrap: "wrap", gap: 20 },
  fot: { flexGrow: 1, flexBasis: 140, borderTopWidth: 2, paddingTop: 10, gap: 2 },
});
