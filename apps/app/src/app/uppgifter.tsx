import { flyttkod, type Flyttat } from "@kardua/passform";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import { Falt } from "@/komponenter/Falt";
import { Knapp } from "@/komponenter/Knapp";
import { Hjalplankar } from "@/komponenter/Hjalplankar";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Uppgifter } from "@/komponenter/Uppgifter";
import { avbokaAviseringar, avbokaRetur } from "@/lib/avisering";
import { lasKod, skrivKod, taEmot } from "@/lib/flytt";
import { taBortFoto } from "@/lib/foto";
import { langdrad } from "@/lib/fotmatt";
import { kannKlart } from "@/lib/kann";
import { glomKopet } from "@/lib/korg";
import { kundforrad, tomKund, useFotpass, useGillade, useHylla, useStad } from "@/lib/kund";
import { flyttlank } from "@/lib/sajten";
import { useSkor } from "@/lib/skor";
import { stader } from "@/lib/stader";
import { t } from "@/lib/texter";

/** Allt appen har sparat: se det, ta med det till en annan enhet eller radera det. */
export default function MinaUppgifter() {
  const router = useRouter();
  const pass = useFotpass();
  const hylla = useHylla();
  const gillade = useGillade();
  const stad = useStad();
  const rader = [
    pass && ([t("verktyg.fotpasset.namn"), langdrad(pass.par)] as const),
    hylla.length > 0 && ([t("verktyg.hyllan.namn"), t("verktyg.hyllan.har", { antal: hylla.length })] as const),
    gillade.length > 0 && ([t("butik.gillade", { antal: gillade.length }).split(",")[0]!, t("konto.gillade", { antal: gillade.length })] as const),
    stad && ([t("dagens.stad"), stader[stad]] as const),
  ].filter((r) => !!r);
  return (
    <Skarm utanFlikar>
      <Topprad />
      <View style={stil.del}>
        <Text sort="rubrik">{t("app.uppgifter.rubrik")}</Text>
        <Text>{t(rader.length ? "app.uppgifter.ingress" : "konto.inget")}</Text>
        {rader.length > 0 ? <Uppgifter rader={rader} /> : <Knapp onPress={() => router.push("/fotpass")}>{t("konto.mat")}</Knapp>}
      </View>
      {rader.length > 0 && <Skicka />}
      <Hamta />
      {rader.length > 0 && <Radera />}
      <Hjalplankar />
    </Skarm>
  );
}

function Skicka() {
  const butiken = useSkor();
  const skicka = async () => {
    const kod = await skrivKod(kundforrad.las(), butiken, t("fotpasset.du"));
    await Share.share({ message: flyttlank(kod) ?? kod, title: t("konto.flytta.delaText") }).catch(() => {});
  };
  return (
    <View style={stil.del}>
      <Text sort="mellan" accessibilityRole="header">{t("konto.flytta.rubrik")}</Text>
      <Text>{t("konto.flytta.text")}</Text>
      <Knapp sort="ram" onPress={() => void skicka()}>{t("konto.flytta.skicka")}</Knapp>
      <Text sort="liten" farg="tyst">{t("konto.flytta.privat")}</Text>
    </View>
  );
}

/** Det någon skickat till sig själv från sajten eller en annan telefon. Inget sparas förrän man säger ja. */
function Hamta() {
  const [text, sattText] = useState("");
  const [kom, sattKom] = useState<Flyttat | "trasig" | "klart" | null>(null);
  const las = async () => sattKom((await lasKod(flyttkod(text))) ?? "trasig");
  return (
    <View style={stil.del}>
      <Text sort="mellan" accessibilityRole="header">{t("app.uppgifter.hamta")}</Text>
      {kom === "klart" ? <Text accessibilityLiveRegion="polite">{t("app.uppgifter.klart")}</Text> : kom && kom !== "trasig" ? (
        <>
          <Text accessibilityLiveRegion="polite">{t("konto.flytta.kom")}: {t("konto.flytta.innehall", { pass: Math.min(1, kom.personer.length), skor: kom.hylla.length, gillade: kom.svep.filter((s) => s.ja).length })}</Text>
          <Knapp onPress={() => { kundforrad.skriv((k) => taEmot(k, kom)); kannKlart(); sattText(""); sattKom("klart"); }}>{t("konto.flytta.spara")}</Knapp>
          <Knapp sort="text" onPress={() => { sattText(""); sattKom(null); }}>{t("konto.flytta.nej")}</Knapp>
        </>
      ) : (
        <>
          <Text>{t("app.uppgifter.hamtaText")}</Text>
          <Falt etikett={t("app.uppgifter.lank")} value={text} onChangeText={(s) => { sattText(s); sattKom(null); }} autoCapitalize="none" autoCorrect={false} spellCheck={false} fel={kom === "trasig" ? t("app.uppgifter.trasig") : null} />
          <Knapp sort="ram" av={!text.trim()} onPress={() => void las()}>{t("app.uppgifter.las")}</Knapp>
        </>
      )}
    </View>
  );
}

function Radera() {
  const [sakert, fraga] = useState(false);
  const radera = () => {
    const { hylla } = kundforrad.las();
    for (const s of hylla) { taBortFoto(s.foto); avbokaRetur(s.id).catch(() => {}); }
    avbokaAviseringar().catch(() => {});
    kundforrad.skriv(tomKund);
    glomKopet();
  };
  return (
    <View style={stil.del}>
      {sakert ? (
        <>
          <Text accessibilityRole="alert">{t("app.uppgifter.sakert")}</Text>
          <View style={stil.knappar}>
            <Knapp sort="ram" onPress={radera}>{t("konto.raderaJa")}</Knapp>
            <Knapp sort="text" onPress={() => fraga(false)}>{t("konto.behall")}</Knapp>
          </View>
        </>
      ) : <Knapp sort="text" farg="fel" onPress={() => fraga(true)}>{t("konto.radera")}</Knapp>}
    </View>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 14, paddingBottom: 28 },
  knappar: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 16 },
});
