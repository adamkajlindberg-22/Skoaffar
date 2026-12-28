import { antalGanger, behover, kostnadPerGang } from "@kardua/passform";
import { useRouter } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Aretband } from "@/komponenter/Aretband";
import { Bild } from "@/komponenter/Bild";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Tryck } from "@/komponenter/Tryck";
import { Vagg } from "@/komponenter/Vagg";
import { Verktygsrad } from "@/komponenter/Verktygsrad";
import { scener } from "@/lib/bilder";
import { vardnyckel } from "@/lib/dagens";
import { idag } from "@/lib/datum";
import { visaPris } from "@/lib/form";
import { useHylla, type Hyllsko } from "@/lib/kund";
import { t } from "@/lib/texter";

export default function Hylla() {
  const router = useRouter();
  const hylla = useHylla();
  const { width } = useWindowDimensions();
  if (!hylla.length) return <Tom />;
  return (
    <Skarm>
      <View style={stil.topp}>
        <Text sort="rubrik">{t("hyllan.titel")}</Text>
        <Knapp sort="text" farg="lank" etikett={t("hyllan.laggTill")} onPress={() => router.push("/hyllan/lagg-till")}>{t("produkt.laggTill")}</Knapp>
      </View>
      <Vagg skor={hylla} bredd={width} />
      <Sammanfattning hylla={hylla} bredd={width} />
    </Skarm>
  );
}

/** Samma skor som i bilden, med dagar och det som behöver göras. */
function Rad({ sko }: { sko: Hyllsko }) {
  const router = useRouter();
  const ljus = useLjus();
  const vard = behover(sko, idag());
  const ganger = sko.paVag ? t("hyllan.paVag") : t("app.hyllan.ganger", { antal: antalGanger(sko) });
  const rad = vard ? t(`hyllan.vard.${vard}`) : null;
  return (
    <Tryck ner={0.985} accessibilityRole="link" accessibilityLabel={[sko.namn, ganger, rad].filter(Boolean).join(". ")} onPress={() => router.push({ pathname: "/hyllan/[id]", params: { id: sko.id } })} style={[stil.rad, { borderTopColor: ljus.kant }]}>
      <View style={stil.namn}><Text sort="stark">{sko.namn}</Text><Text farg="tyst">{ganger}</Text></View>
      {rad && <Text sort="liten">{rad}</Text>}
    </Tryck>
  );
}

/** En mening om den sko som säger mest: först den som behöver vård, annars den som gett mest för pengarna. */
function Sammanfattning({ hylla, bredd }: { hylla: Hyllsko[]; bredd: number }) {
  const router = useRouter();
  const dag = idag();
  const raknade = hylla.flatMap((s) => { const k = kostnadPerGang(s); return k === null ? [] : [{ s, k, v: behover(s, dag) }]; }).sort((a, b) => Number(!!b.v) - Number(!!a.v) || a.k - b.k);
  const basta = raknade[0];
  return (
    <View style={stil.panel}>
      {basta && <Text>{t("app.hyllan.summa", { namn: basta.s.namn, pris: visaPris({ belopp: basta.k, valuta: "SEK" }) })} {basta.v ? t(vardnyckel[basta.v]) : ""}</Text>}
      <Knapp onPress={() => router.push("/hyllan/dagens")}>{t("hyllan.dagens")}</Knapp>
      <View>{hylla.map((s) => <Rad key={s.id} sko={s} />)}</View>
      <Aretband hylla={hylla} bredd={bredd} />
      <Verktygen />
      <Text sort="liten" farg="tyst">{t("app.hyllan.sparas")}</Text>
    </View>
  );
}

function Tom() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  return (
    <Skarm>
      <View style={stil.tom}><Text sort="rubrik">{t("app.hyllan.tom")}</Text></View>
      <Bild source={scener.hyllan} style={{ width, height: width * 0.72, marginVertical: 20 }} contentPosition="right" accessible={false} />
      <View style={stil.tom}>
        <Text>{t("app.hyllan.tomText")}</Text>
        <Knapp onPress={() => router.push("/hyllan/lagg-till")}>{t("hyllan.laggTill")}</Knapp>
        <Verktygen />
      </View>
    </Skarm>
  );
}

/** Det man gör med skor man redan har. */
function Verktygen() {
  const router = useRouter();
  return (
    <View>
      <Text sort="mellan" style={stil.verktyg}>{t("verktyg.grupp.ha")}</Text>
      <Verktygsrad namn="provrundan" gor={() => router.push("/hyllan/prova")} />
      <Verktygsrad namn="packa" gor={() => router.push("/hyllan/packa")} />
      <Verktygsrad namn="skovard" gor={() => router.push("/hyllan/vard")} />
      <Verktygsrad namn="laga" gor={() => router.push("/hyllan/laga")} />
      <Verktygsrad namn="snorningen" gor={() => router.push("/hyllan/snorning")} />
      <View style={stil.vidare}>
        <Knapp sort="text" onPress={() => router.push("/verktyg")}>{t("app.verktyg.alla")}</Knapp>
        <Knapp sort="text" onPress={() => router.push("/uppgifter")}>{t("app.uppgifter.rubrik")}</Knapp>
      </View>
    </View>
  );
}

const stil = StyleSheet.create({
  topp: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", columnGap: 16, paddingHorizontal: SIDA, paddingBottom: 14 },
  rad: { minHeight: 56, justifyContent: "center", paddingVertical: 12, borderTopWidth: 1, gap: 2 },
  namn: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", columnGap: 8 },
  panel: { paddingHorizontal: SIDA, paddingTop: 22, gap: 18 },
  tom: { paddingHorizontal: SIDA, gap: 16 },
  vidare: { flexDirection: "row", flexWrap: "wrap", columnGap: 24, paddingTop: 8 },
  verktyg: { paddingTop: 14, paddingBottom: 10 },
});
