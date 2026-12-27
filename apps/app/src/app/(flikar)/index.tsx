import { sok, tolkaFraga, type Sko } from "@kardua/shopify";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useDeferredValue, useState } from "react";
import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Falt } from "@/komponenter/Falt";
import { Knapp } from "@/komponenter/Knapp";
import { Lampa } from "@/komponenter/Lampa";
import { Ljus } from "@/komponenter/Ljus";
import { Reglage } from "@/komponenter/Reglage";
import { SIDA, Statusrad } from "@/komponenter/Skarm";
import { Skokort } from "@/komponenter/Skokort";
import { Text } from "@/komponenter/Text";
import { Val } from "@/komponenter/Val";
import { scener } from "@/lib/bilder";
import { sockelns } from "@/lib/foten";
import { antalVaror, useKorg } from "@/lib/korg";
import { useFotpass, useGillade } from "@/lib/kund";
import { delaUpp } from "@/lib/passa";
import { useSkor } from "@/lib/skor";
import { t } from "@/lib/texter";

/** En stor bild, sedan två bredvid varandra. Med stor text står korten under varandra. */
function rader(skor: readonly Sko[], enspalt: boolean): Sko[][] {
  if (enspalt) return skor.map((s) => [s]);
  const ut: Sko[][] = [];
  for (let i = 0; i < skor.length; ) {
    const antal = ut.length % 2 === 0 ? 1 : 2;
    ut.push(skor.slice(i, i + antal));
    i += antal;
  }
  return ut;
}

export default function Skor() {
  const skor = useSkor();
  const pass = useFotpass();
  const { korg } = useKorg();
  const { width, fontScale } = useWindowDimensions();
  const kant = useSafeAreaInsets();
  const router = useRouter();
  const { visa } = useLocalSearchParams<{ visa?: string }>();
  const [text, sattText] = useState("");
  const [sitter, sattSitter] = useState(true);
  const fraga = useDeferredValue(text.trim());

  const traffar = fraga ? sok(skor, tolkaFraga(fraga)).map((r) => r.sko) : skor;
  /* De gillade visas alltid, även de som inte sitter. Det står på varje sko. */
  const bara = visa === "gillade";
  const gillade = useGillade().flatMap((h) => traffar.find((s) => s.handle === h) ?? []);
  const { visas, dolda, utanMatt } = bara ? { visas: gillade, dolda: 0, utanMatt: 0 } : delaUpp(traffar, pass?.par ?? null, sitter);
  const antal = antalVaror(korg);
  const lista = rader(visas, fontScale > 1.4 || width < 340);
  const antalRader = lista.length;

  return (
    <View style={stil.full}>
      <Statusrad ljus={false} />
      <FlatList
        data={lista}
        keyExtractor={(r) => r.map((s) => s.handle).join()}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={{ paddingTop: pass ? kant.top + 12 : 0 }}>
            {!pass && <Hero bredd={width} mat={() => router.push("/fotpass")} />}
            <View style={[stil.huvud, !pass && { paddingTop: 32 }]}>
              <View style={stil.rubrikrad}>
                <Text sort={pass ? "rubrik" : "mellan"}>{t("butik.rubrik")}</Text>
                {antal > 0 && <Knapp sort="text" farg="lank" onPress={() => router.push("/korg")}>{t("app.skor.korg", { antal })}</Knapp>}
              </View>
              <Falt etikett={t("sokning.etikett")} doldEtikett placeholder={t("sokning.platshallare")} value={text} onChangeText={sattText} returnKeyType="search" autoCorrect={false} clearButtonMode="while-editing" enterKeyHint="search" />
              <Val etikett={t("app.skor.lista")} val={[["alla", t("butik.alla")], ["gillade", t("app.skor.gillade", { antal: gillade.length })]]} valda={[bara ? "gillade" : "alla"]} valj={(v) => router.setParams({ visa: v })} />
              {pass && !bara && <Filter sitter={sitter} satt={sattSitter} dolda={dolda} utanMatt={utanMatt} />}
              {fraga !== "" && <Text sort="liten" farg="tyst" accessibilityLiveRegion="polite">{visas.length ? t("sokning.antal", { antal: visas.length }) : t("sokning.inga")}</Text>}
              {skor[0]?.exempel && <Text sort="liten" farg="tyst">{t("gemensamt.exempel")}</Text>}
            </View>
          </View>
        }
        ListEmptyComponent={fraga ? undefined : <Tomt gillade={bara} visaAlla={() => sattSitter(false)} />}
        ListFooterComponent={bara && visas.length > 0 ? <View style={stil.huvud}><Knapp sort="ram" onPress={() => router.push("/svep")}>{t("app.skor.svep")}</Knapp></View> : undefined}
        renderItem={({ item, index }) => (
          <>
            <View style={stil.par}>
              {item.map((s, i) => <Skokort key={s.handle} sko={s} bredd={item.length === 2 ? (width - 2) / 2 : width} plats={item.length === 1 ? "hel" : i ? "hoger" : "vanster"} />)}
            </View>
            {!bara && !fraga && index === Math.min(1, antalRader - 1) && <Svepbild bredd={width} />}
          </>
        )}
      />
    </View>
  );
}

/** Hur många skor som är dolda, och varför. */
function Filter({ sitter, satt, dolda, utanMatt }: { sitter: boolean; satt: (v: boolean) => void; dolda: number; utanMatt: number }) {
  const text = !sitter ? t("app.skor.visarAlla") : dolda === 0 && utanMatt > 0 ? t("app.skor.doldaUtanMatt", { antal: utanMatt }) : [dolda > 0 && t("app.skor.dolda", { antal: dolda }), utanMatt > 0 && t("butik.utanMatt", { antal: utanMatt })].filter(Boolean).join(" ");
  return (
    <View>
      <Reglage pa={sitter} satt={satt} etikett={t("butik.sitter")} hjalp={t("app.skor.sitterHjalp")} />
      {text !== "" && <Text sort="liten" farg="tyst" accessibilityLiveRegion="polite">{text}</Text>}
    </View>
  );
}

/** Listan är tom för att inget sitter, eller för att man inte har gillat något än. Båda har en väg vidare. */
function Tomt({ gillade, visaAlla }: { gillade: boolean; visaAlla: () => void }) {
  const router = useRouter();
  return (
    <View style={stil.huvud}>
      <Text>{t(gillade ? "butik.ingaGillade" : "app.skor.ingetSitter")}</Text>
      {gillade ? <Knapp onPress={() => router.push("/svep")}>{t("butik.tillSvep")}</Knapp> : <Knapp onPress={visaAlla}>{t("butik.visaAlla")}</Knapp>}
    </View>
  );
}

/** Vägen till Svep, mellan skorna: två som möts på gatan. */
function Svepbild({ bredd }: { bredd: number }) {
  const router = useRouter();
  return (
    <View style={stil.svep}>
      <Image source={scener.motas} style={{ width: bredd, height: bredd * 0.86 }} contentFit="cover" accessible={false} />
      <View style={[stil.huvud, stil.svepord]}>
        <Text sort="mellan">{t("svep.rubrik")}</Text>
        <Text>{t("app.skor.svepText")}</Text>
        <Knapp sort="ram" onPress={() => router.push("/svep")} style={{ alignSelf: "flex-start" }}>{t("app.skor.svep")}</Knapp>
      </View>
    </View>
  );
}

/** Första mötet: skon på sockeln, lampan över foten och en knapp. */
function Hero({ bredd, mat }: { bredd: number; mat: () => void }) {
  const [hel, sattHel] = useState(false);
  const { fontScale } = useWindowDimensions();
  const hojd = (bredd * 2116) / 1290;
  /* Med stor text eller på en smal telefon får orden inte plats på sockeln. Då står de under bilden, och sockeln skärs av så att rubriken ändå syns direkt. */
  const under = fontScale > 1.2 || bredd < 350;
  const ord = (
    <View style={under ? stil.under : [stil.pa, { height: hojd * 0.46 }]} pointerEvents="box-none">
      <View style={stil.ord} pointerEvents="none">
        <Text sort="hero">{t("start.hero.rubrik")}</Text>
        <Text>{t("start.hero.ingress")}</Text>
      </View>
      <View style={stil.knappar}>
        <Knapp onPress={mat} style={stil.brett}>{t("start.hero.mat")}</Knapp>
        <Knapp sort="ram" onPress={() => sattHel(!hel)} etikett={t(hel ? "start.hero.dagsljus" : "start.hero.hela")}>{t(hel ? "produkt.dagsljus" : "produkt.genomlys")}</Knapp>
      </View>
    </View>
  );
  return (
    <View>
      <View style={under && { height: hojd * 0.6, overflow: "hidden" }}>
        <Lampa
          bredd={bredd}
          hojd={hojd}
          hel={hel}
          vila={{ x: 58, y: 42 }}
          granser={{ x: [14, 82], y: [18, 47] }}
          storlek={0.38}
          fot={sockelns}
          dag={<Image source={scener.heroDag} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={t("start.hero.alt")} />}
          rontgen={scener.heroRontgen}
          altRontgen={t("start.hero.altRontgen")}
        />
      </View>
      {/* Sockeln är blå, så orden på den har röntgenljusets färger. */}
      {under ? ord : <Ljus namn="rontgen">{ord}</Ljus>}
    </View>
  );
}

const stil = StyleSheet.create({
  full: { flex: 1 },
  huvud: { paddingHorizontal: SIDA, paddingBottom: 24, gap: 12 },
  rubrikrad: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", columnGap: 16, minHeight: 48 },
  svep: { paddingBottom: 12 },
  svepord: { paddingTop: 20 },
  par: { flexDirection: "row", gap: 2 },
  pa: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: SIDA, paddingTop: 28, paddingBottom: 24, justifyContent: "space-between" },
  under: { paddingHorizontal: SIDA, paddingTop: 24, gap: 24 },
  ord: { gap: 8 },
  knappar: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  brett: { flexGrow: 1 },
});
