import { langstaFoten } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DeladBild } from "@/komponenter/DeladBild";
import { Domtext } from "@/komponenter/Dom";
import { Knapp } from "@/komponenter/Knapp";
import { Lampa } from "@/komponenter/Lampa";
import { Ljus, useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Storlekar } from "@/komponenter/Storlekar";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Tryck } from "@/komponenter/Tryck";
import { Uppgifter } from "@/komponenter/Uppgifter";
import { Uppifran } from "@/komponenter/Uppifran";
import { bild } from "@/lib/bilder";
import { leveransdag, visaDag, visaPris } from "@/lib/form";
import { skons } from "@/lib/foten";
import { laggIKorgen, useKorg } from "@/lib/korg";
import { gilla, useFotpass, useGillade } from "@/lib/kund";
import { kannKlart, kannVal } from "@/lib/kann";
import { basta, exempelfot, mattFor } from "@/lib/passa";
import { useSkor } from "@/lib/skor";
import { rada, skrivTal, sprak, t, tfri, versal } from "@/lib/texter";

export default function Skosida() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const router = useRouter();
  const sko = useSkor().find((s) => s.handle === handle);
  if (sko) return <Skon key={sko.handle} sko={sko} />;
  return (
    <Skarm utanFlikar>
      <Topprad />
      <View style={stil.del}>
        <Text sort="rubrik">{t("app.sko.finnsInte")}</Text>
        <Knapp onPress={() => router.replace("/")}>{t("app.sidan.hem")}</Knapp>
      </View>
    </Skarm>
  );
}

function Skon({ sko }: { sko: Sko }) {
  const router = useRouter();
  const kant = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const lugnt = useReducedMotion();
  const pass = useFotpass();
  const { jobbar, fel } = useKorg();
  const [hel, sattHel] = useState(false);
  const [vald, valj] = useState<number | null>(null);
  const [klar, sattKlar] = useState(false);

  const par = pass?.par ?? exempelfot;
  const forslag = pass ? basta(sko, pass.par) : null;
  const eu = vald ?? forslag?.storlek.eu ?? null;
  const storlek = sko.storlekar.find((s) => s.eu === eu) ?? null;
  /* Utan vald storlek visas den som passar foten, så att bilden aldrig är tom. */
  const visad = storlek ?? sko.storlekar.find((s) => s.eu === basta(sko, par, { raknade: true, slut: true })?.storlek.eu) ?? sko.storlekar[0]!;
  const rontgen = bild(sko.bilder.rontgen);
  const slut = storlek !== null && !storlek.iLager;
  const koptext = !storlek ? t("produkt.valjStorlek") : slut ? t("passning.slut", { storlek: skrivTal(storlek.eu) }) : t("produkt.lagg", { storlek: skrivTal(storlek.eu) });
  const dagbild = <DeladBild handle={sko.handle} source={bild(rontgen ? sko.bilder.dag : sko.bilder.kort)} style={{ width, height: width }} accessibilityLabel={sko.alt[sprak]} />;

  const lagg = async () => {
    if (!storlek) return;
    const ok = await laggIKorgen(storlek.variantId);
    sattKlar(ok);
    if (ok) kannKlart();
  };

  return (
    <Skarm
      utanTopp
      utanFlikar
      fot={
        klar
          ? <View style={stil.knappar}><Text sort="stark" accessibilityLiveRegion="polite" style={stil.vaxer}>{t("produkt.iKorgen")}</Text><Knapp onPress={() => router.push("/korg")}>{t("app.sko.oppnaKorg")}</Knapp></View>
          : <Knapp av={!storlek || slut || jobbar} onPress={lagg}>{koptext}</Knapp>
      }
    >
      <View>
        {rontgen ? (
          <Lampa bredd={width} hojd={width} hel={hel} vila={{ x: 65, y: 50 }} granser={{ x: [14, 86], y: [24, 60] }} fot={skons} dag={dagbild} rontgen={rontgen} altRontgen={t("produkt.altRontgen", { namn: sko.namn })} />
        ) : dagbild}
        <Tillbaka topp={kant.top} />
        <Gilla sko={sko} topp={kant.top} />
      </View>
      {rontgen && (
        <View style={stil.under}>
          <Text sort="liten" farg="tyst" style={stil.vaxer}>{hel ? `${t("produkt.altRontgen", { namn: sko.namn })}.` : t(lugnt ? "app.sko.lampa" : "produkt.draLampan")}</Text>
          <Knapp sort="ram" onPress={() => sattHel(!hel)} etikett={t(hel ? "rontgen.dagsljus" : "rontgen.hela")}>{t(hel ? "produkt.dagsljus" : "produkt.genomlys")}</Knapp>
        </View>
      )}

      <View style={[stil.del, !rontgen && { paddingTop: 24 }]}>
        <View style={{ gap: 4 }}>
          <View style={stil.namn}>
            <Text sort="rubrik">{sko.namn}</Text>
            <View style={stil.pris}>
              {sko.forePris && <Text farg="tyst" style={{ textDecorationLine: "line-through" }}>{visaPris(sko.forePris)}</Text>}
              <Text sort="mellan" accessibilityRole="none">{visaPris(sko.pris)}</Text>
            </View>
          </View>
          <Text farg="tyst">{sko.rubrik[sprak]}</Text>
          {sko.lagstaPris30 && <Text sort="liten" farg="tyst">{t("produkt.lagsta30", { pris: visaPris(sko.lagstaPris30) })}</Text>}
        </View>
        <View style={{ gap: 4 }}>
          <View style={stil.namn}>
            <Text sort="stark" accessibilityRole="header">{t("passning.storlek")}</Text>
            <Text sort="liten" farg="tyst">{t(`passning.last_${sko.last ?? "saknas"}`)}</Text>
          </View>
          <Storlekar sko={sko} eu={eu} sitter={forslag?.passning === "sitter" ? forslag.storlek.eu : null} valj={(n) => { valj(n); sattKlar(false); }} />
        </View>
      </View>

      <Ljus namn="rontgen">
        <Panel>
          {visad.matt && <Uppifran fot={langstaFoten(par).fot.langd} sko={mattFor(visad).inreLangd} storlek={visad.eu} langd={width} ritad={sko.typ !== "sneaker"} />}
          <View style={stil.dom}>
            <Domtext sko={sko} storlek={visad} par={par} exempel={!pass} />
            {!pass && <Knapp sort="ram" onPress={() => router.push("/fotpass")}>{t("produkt.matDig")}</Knapp>}
          </View>
        </Panel>
      </Ljus>

      <View style={[stil.del, { paddingTop: 28 }]}>
        <Text>{sko.beskrivning[sprak]}</Text>
        {sko.bilder.fri && <Knapp sort="text" onPress={() => router.dismissTo({ pathname: "/studion", params: { sko: sko.handle } })}>{t("produkt.prova")}</Knapp>}
        <Fakta sko={sko} />
        <Text sort="liten" farg="tyst">
          {sko.exempel ? t("app.sko.exempel") : `${sko.leveransdagar ? `${t("produkt.hosDig", { dag: visaDag(leveransdag(sko.leveransdagar[1])) })} ` : ""}${t("korg.oppetKop")}`}
        </Text>
        {fel && <Text farg="fel" accessibilityRole="alert">{t("korg.fel")}</Text>}
      </View>
    </Skarm>
  );
}

/** Vägen tillbaka ligger på bilden, på egen botten så att den alltid går att läsa. */
function Tillbaka({ topp }: { topp: number }) {
  const router = useRouter();
  const ljus = useLjus();
  return (
    <Tryck onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={[stil.platta, { left: SIDA, top: topp + 8, backgroundColor: ljus.botten }]}>
      <Text sort="knapp">{t("gemensamt.tillbaka")}</Text>
    </Tryck>
  );
}

/** Samma lista som i Svep. De gillade finns i fliken Skor. */
function Gilla({ sko, topp }: { sko: Sko; topp: number }) {
  const ljus = useLjus();
  const ja = useGillade().includes(sko.handle);
  return (
    <Tryck
      accessibilityLabel={t("app.sko.gilla", { namn: sko.namn })}
      accessibilityState={{ selected: ja }}
      aria-pressed={ja}
      onPress={() => { kannVal(); gilla(sko.handle, !ja); }}
      style={[stil.platta, { right: SIDA, top: topp + 8, backgroundColor: ja ? ljus.text : ljus.botten }]}
    >
      <Text sort="knapp" style={ja && { color: ljus.botten }}>{t(ja ? "produkt.gillad" : "produkt.gilla")}</Text>
    </Tryck>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return <View style={{ backgroundColor: useLjus().botten, paddingVertical: 24, gap: 12 }}>{children}</View>;
}

function Fakta({ sko }: { sko: Sko }) {
  const m = (k: string | null) => tfri(`material.${k ?? "saknas"}`);
  return (
    <Uppgifter
      rader={[
        [t("produkt.gjordFor"), versal(rada([...sko.underlag.map((u) => t(`underlag.${u}`)), ...sko.vader.map((v) => t(`vader.${v}`))].map((s) => s.toLowerCase())))],
        [t("produkt.ovandel"), m(sko.material.ovandel)],
        [t("jamfor.sula"), m(sko.material.yttersula)],
        [t("jamfor.klack"), sko.klackMm === null ? t("jamfor.saknas") : t("gemensamt.mm", { tal: sko.klackMm })],
      ]}
    />
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 24, paddingBottom: 24 },
  under: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, paddingHorizontal: SIDA, paddingVertical: 14 },
  vaxer: { flex: 1, minWidth: 140 },
  knappar: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 },
  namn: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", columnGap: 16 },
  pris: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  dom: { paddingHorizontal: SIDA, gap: 16 },
  platta: { position: "absolute", minHeight: 48, paddingHorizontal: 16, justifyContent: "center", borderRadius: 6 },
});
