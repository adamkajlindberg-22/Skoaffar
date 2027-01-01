import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View, type ViewInstance } from "react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avfotas, Bild } from "@/komponenter/Bild";
import { Knapp } from "@/komponenter/Knapp";
import { Ljus, useLjus } from "@/komponenter/Ljus";
import { SIDA, Statusrad } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { punkten, Tryck } from "@/komponenter/Tryck";
import { Vagg } from "@/komponenter/Vagg";
import { scener } from "@/lib/bilder";
import { idag } from "@/lib/datum";
import { delaYta, kanDela } from "@/lib/dela";
import { kannVal } from "@/lib/kann";
import { useHylla } from "@/lib/kund";
import { skoaret, type Bladfoto } from "@/lib/skoaret";
import { t } from "@/lib/texter";
import { arsfoto } from "@/lib/hyllfoto";

const fotot = (f: Bladfoto, ruta: number) => ("scen" in f ? { source: scener.kullersten } : arsfoto(f.sko, ruta, f.andra) ?? { source: scener.hyllan });

/** Ditt skoår. Hyllans dagar som några foton med varsin siffra. Räknas ut i telefonen, och delas bara om man skickar bilden. */
export default function Skoaret() {
  return <Ljus namn="rontgen"><Bladen /></Ljus>;
}

function Bladen() {
  const router = useRouter();
  const ljus = useLjus();
  const lugnt = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const kant = useSafeAreaInsets();
  const hylla = useHylla();
  const ar = useMemo(() => skoaret(hylla, idag()), [hylla]);
  const [nr, ga] = useState(0);
  const [delbar, sattDelbar] = useState(false);
  const [lage, sattLage] = useState<"klar" | "jobbar" | "fel">("klar");
  const yta = useRef<ViewInstance>(null);
  useEffect(() => { kanDela().then(sattDelbar, () => {}); }, []);
  const stang = () => (router.canGoBack() ? router.back() : router.replace("/hyllan"));
  if (!ar) return <View style={[stil.full, stil.tom, { backgroundColor: ljus.botten, paddingTop: kant.top + 24 }]}><Statusrad ljus /><Text sort="rubrik">{t("hyllan.aret.rubrik")}</Text><Text>{t("app.hyllan.tomText")}</Text><Knapp onPress={() => router.replace("/hyllan/lagg-till")}>{t("hyllan.laggTill")}</Knapp><Knapp sort="text" onPress={stang}>{t("gemensamt.stang")}</Knapp></View>;
  const i = Math.min(nr, ar.blad.length - 1);
  const b = ar.blad[i]!;
  const sista = i === ar.blad.length - 1;
  const steg = (d: number) => { const till = Math.min(ar.blad.length - 1, Math.max(0, i + d)); if (till !== i) { kannVal(); ga(till); } };
  const spara = async () => {
    sattLage("jobbar");
    sattLage(await delaYta(yta, "kardua-skoar").then(() => "klar" as const, () => "fel" as const));
  };
  return (
    <View style={[stil.full, { backgroundColor: ljus.botten }]}>
      <Statusrad ljus={false} />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
        <View ref={yta} collapsable={false} style={[stil.vaxer, { backgroundColor: ljus.botten }]}>
          <View style={{ height: height * 0.54, overflow: "hidden" }}>
            <Animated.View key={b.nyckel} entering={lugnt ? undefined : FadeIn.duration(260)} style={StyleSheet.absoluteFill}>
              <Avfotas value>{"scen" in b.foto && b.foto.scen === "hylla" ? <Vagg skor={hylla} bredd={width} /> : <Bild {...fotot(b.foto, width / (height * 0.54))} style={StyleSheet.absoluteFill} accessible={false} />}</Avfotas>
            </Animated.View>
            {/* Ligger ovanpå, så att ett tryck på en sko i hyllan bläddrar och inte öppnar skon. */}
            <Tryck ner={1} accessible={false} onPress={(e) => steg(punkten(e).x < width * 0.3 ? -1 : 1)} style={StyleSheet.absoluteFill} />
          </View>
          <View style={stil.ord} accessibilityLiveRegion="polite">
            <Text farg="tyst">{sista ? t("hyllan.aret.rubrik") : t("hyllan.aret.nr", { nr: i + 1, antal: ar.blad.length })}</Text>
            <Text sort="hero">{b.stort}</Text>
            <Text sort="ingress">{b.text}</Text>
          </View>
        </View>
        <View style={[stil.fot, { paddingBottom: kant.bottom + 16 }]}>
          <View style={stil.steg} accessible={false}>{ar.blad.map((x, n) => <View key={x.nyckel} style={[stil.streck, { backgroundColor: n <= i ? ljus.text : ljus.kant }]} />)}</View>
          {lage === "fel" && <Text accessibilityRole="alert">{t("app.aret.fel")}</Text>}
          <View style={stil.knappar}>
            <Knapp sort="ram" av={i === 0} onPress={() => steg(-1)}>{t("hyllan.aret.bakat")}</Knapp>
            {!sista ? <Knapp onPress={() => steg(1)}>{t("hyllan.aret.framat")}</Knapp>
              : delbar ? <Knapp av={lage === "jobbar"} onPress={() => void spara()}>{t("app.aret.spara")}</Knapp>
              : <Knapp onPress={stang}>{t("gemensamt.stang")}</Knapp>}
          </View>
        </View>
      </ScrollView>
      <Ljus namn="dag"><Stang topp={kant.top + 8} stang={stang} /></Ljus>
    </View>
  );
}

/** Ligger på fotot, på egen botten så att det alltid går att läsa. */
function Stang({ topp, stang }: { topp: number; stang: () => void }) {
  const ljus = useLjus();
  return <Tryck onPress={stang} style={[stil.platta, { top: topp, backgroundColor: ljus.botten }]}><Text sort="knapp">{t("gemensamt.stang")}</Text></Tryck>;
}

const stil = StyleSheet.create({
  full: { flex: 1 },
  vaxer: { flexGrow: 1 },
  tom: { paddingHorizontal: SIDA, gap: 16 },
  ord: { paddingHorizontal: SIDA, paddingTop: 24, paddingBottom: 16, gap: 8 },
  fot: { paddingHorizontal: SIDA, gap: 16 },
  steg: { flexDirection: "row", gap: 6 },
  streck: { flex: 1, height: 3 },
  knappar: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 12 },
  platta: { position: "absolute", right: SIDA, minHeight: 48, paddingHorizontal: 16, justifyContent: "center", borderRadius: 6 },
});
