import { antalGanger, behover, kostnadPerGang } from "@kardua/passform";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Hyllbild } from "@/komponenter/Hyllbild";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Tryck } from "@/komponenter/Tryck";
import { scener } from "@/lib/bilder";
import { vardnyckel } from "@/lib/dagens";
import { idag } from "@/lib/datum";
import { visaPris } from "@/lib/form";
import { useKund, type Hyllsko } from "@/lib/kund";
import { t } from "@/lib/texter";

export default function Hylla() {
  const router = useRouter();
  const { hylla } = useKund();
  const { width, fontScale } = useWindowDimensions();
  if (!hylla.length) return <Tom />;
  const iRad = fontScale > 1.4 ? 1 : 2;
  const rader = Array.from({ length: Math.ceil(hylla.length / iRad) }, (_, i) => hylla.slice(i * iRad, i * iRad + iRad));
  return (
    <Skarm botten="yta">
      <View style={stil.topp}>
        <Text sort="rubrik">{t("hyllan.titel")}</Text>
        <Knapp sort="text" farg="lank" etikett={t("hyllan.laggTill")} onPress={() => router.push("/hyllan/lagg-till")}>{t("produkt.laggTill")}</Knapp>
      </View>
      {rader.map((r) => <Hyllplan key={r[0]!.id} skor={r} bredd={width / iRad} />)}
      <Sammanfattning hylla={hylla} />
    </Skarm>
  );
}

/** Ett hyllplan. Skorna står på det mörka strecket, som går från kant till kant. */
function Hyllplan({ skor, bredd }: { skor: Hyllsko[]; bredd: number }) {
  const router = useRouter();
  const ljus = useLjus();
  const dag = idag();
  return (
    <View>
      <View style={[stil.plan, { top: bredd * 0.68, backgroundColor: ljus.text }]} />
      <View style={{ flexDirection: "row" }}>
        {skor.map((s) => {
          const vard = behover(s, dag);
          const ganger = s.paVag ? t("hyllan.paVag") : t("app.hyllan.ganger", { antal: antalGanger(s) });
          const rad = vard ? t(`hyllan.vard.${vard}`) : null;
          return (
            <Tryck key={s.id} ner={0.985} accessibilityRole="link" accessibilityLabel={[s.namn, ganger, rad].filter(Boolean).join(". ")} onPress={() => router.push({ pathname: "/hyllan/[id]", params: { id: s.id } })} style={{ width: bredd }}>
              <Hyllbild sko={s} bredd={bredd} hojd={bredd * 0.68} />
              <View style={stil.text}>
                <View style={stil.namn}><Text sort="stark">{s.namn}</Text><Text sort="liten" farg="tyst">{ganger}</Text></View>
                {rad && <Text sort="knapp" style={{ fontSize: 15 }}>{rad}</Text>}
              </View>
            </Tryck>
          );
        })}
      </View>
    </View>
  );
}

/** En mening om den sko som säger mest: först den som behöver vård, annars den som gett mest för pengarna. */
function Sammanfattning({ hylla }: { hylla: Hyllsko[] }) {
  const ljus = useLjus();
  const router = useRouter();
  const dag = idag();
  const raknade = hylla.flatMap((s) => { const k = kostnadPerGang(s); return k === null ? [] : [{ s, k, v: behover(s, dag) }]; }).sort((a, b) => Number(!!b.v) - Number(!!a.v) || a.k - b.k);
  const basta = raknade[0];
  return (
    <View style={[stil.panel, { backgroundColor: ljus.botten }]}>
      {basta && <Text>{t("app.hyllan.summa", { namn: basta.s.namn, pris: visaPris({ belopp: basta.k, valuta: "SEK" }) })} {basta.v ? t(vardnyckel[basta.v]) : ""}</Text>}
      <Knapp onPress={() => router.push("/hyllan/dagens")}>{t("hyllan.dagens")}</Knapp>
      <Knapp sort="text" onPress={() => router.push("/hyllan/vard")}>{t("skovard.titel")}</Knapp>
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
      <Image source={scener.hyllan} style={{ width, height: width * 0.86, marginVertical: 20 }} contentFit="cover" accessible={false} />
      <View style={stil.tom}>
        <Text>{t("app.hyllan.tomText")}</Text>
        <Knapp onPress={() => router.push("/hyllan/lagg-till")}>{t("hyllan.laggTill")}</Knapp>
        <Knapp sort="text" onPress={() => router.push("/hyllan/vard")}>{t("skovard.titel")}</Knapp>
      </View>
    </Skarm>
  );
}

const stil = StyleSheet.create({
  topp: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", columnGap: 16, paddingHorizontal: SIDA, paddingBottom: 8 },
  plan: { position: "absolute", left: 0, right: 0, height: 3 },
  text: { paddingHorizontal: SIDA, paddingTop: 12, paddingBottom: 22, gap: 2 },
  namn: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", columnGap: 8 },
  panel: { flexGrow: 1, paddingHorizontal: SIDA, paddingTop: 22, paddingBottom: 32, marginBottom: -32, gap: 16 },
  tom: { paddingHorizontal: SIDA, gap: 16 },
});
