import { sok, tolkaFraga } from "@kardua/shopify";
import { useRef, useState } from "react";
import { StyleSheet, View, type ScrollViewInstance } from "react-native";
import { Falt } from "@/komponenter/Falt";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Skorad } from "@/komponenter/Skorad";
import { Text } from "@/komponenter/Text";
import { Tryck } from "@/komponenter/Tryck";
import { arVardfraga, varfor } from "@/lib/skal";
import { useSkor } from "@/lib/skor";
import { t } from "@/lib/texter";

const forslag = [t("sokning.forslag1"), t("sokning.forslag2"), t("sokning.forslag3")];

export default function Fraga() {
  const skor = useSkor();
  const ljus = useLjus();
  const rulle = useRef<ScrollViewInstance>(null);
  const [text, sattText] = useState("");
  const [stalld, stall] = useState("");
  const visa = (s: string) => {
    if (!s.trim()) return;
    sattText(s);
    stall(s.trim());
    rulle.current?.scrollTo({ y: 0, animated: false });
  };

  if (!stalld) {
    return (
      <Skarm ref={rulle} style={stil.del}>
        <Text sort="rubrik">{t("app.fraga.rubrik")}</Text>
        <Text>{t("app.fraga.ingress")}</Text>
        <Falt etikett={t("sokning.etikett")} doldEtikett multiline value={text} onChangeText={sattText} maxLength={300} submitBehavior="blurAndSubmit" returnKeyType="search" onSubmitEditing={() => visa(text)} />
        <Knapp av={!text.trim()} onPress={() => visa(text)}>{t("app.fraga.knapp")}</Knapp>
        <View style={{ gap: 4 }}>
          <Text sort="liten" farg="tyst">{t("sokning.tipsa")}</Text>
          {forslag.map((f) => (
            <Tryck key={f} ner={0.985} onPress={() => visa(f)} style={[stil.forslag, { borderTopColor: ljus.kant }]}><Text>{f}</Text></Tryck>
          ))}
        </View>
      </Skarm>
    );
  }

  const vard = arVardfraga(stalld);
  const svar = vard ? [] : sok(skor, tolkaFraga(stalld)).slice(0, 3);
  return (
    <Skarm ref={rulle} style={stil.del}>
      <View accessible accessibilityLabel={`${t("app.fraga.din")}: ${stalld}`} style={[stil.fraga, { backgroundColor: ljus.yta }]}><Text sort="stark">{stalld}</Text></View>
      {vard ? (
        <><Text sort="rubrik">{t("app.fraga.vard")}</Text><Text>{t("app.fraga.vardText")}</Text></>
      ) : svar.length ? (
        <View style={{ gap: 24 }} accessibilityLiveRegion="polite">
          {svar.map(({ sko, skal }) => <Skorad key={sko.handle} sko={sko} varfor={varfor(sko, skal)} />)}
        </View>
      ) : (
        <><Text sort="rubrik">{t("app.fraga.inget")}</Text><Text>{t("app.fraga.ingetTips")}</Text></>
      )}
      <View style={{ gap: 14 }}>
        {!vard && <Text sort="liten" farg="tyst">{t("app.fraga.sa")} {svar[0]?.sko.exempel ? t("gemensamt.exempel") : ""}</Text>}
        <Knapp onPress={() => stall("")}>{t("app.fraga.ny")}</Knapp>
      </View>
    </Skarm>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 20 },
  forslag: { minHeight: 52, justifyContent: "center", borderTopWidth: 1, paddingVertical: 12 },
  fraga: { padding: 16 },
});
