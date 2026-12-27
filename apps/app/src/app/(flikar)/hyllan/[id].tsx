import { behover, kostnadPerGang } from "@kardua/passform";
import { exempelvard } from "@kardua/shopify";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Alert, StyleSheet, useWindowDimensions, View } from "react-native";
import { Hyllbild } from "@/komponenter/Hyllbild";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Uppgifter } from "@/komponenter/Uppgifter";
import { idag } from "@/lib/datum";
import { visaKortDag, visaPris } from "@/lib/form";
import { taBortFoto } from "@/lib/foto";
import { kannKlart } from "@/lib/kann";
import { andraHyllsko, angraTaPa, taBortHyllsko, taPa, useKund } from "@/lib/kund";
import { finnSko } from "@/lib/skor";
import { rada, skrivTal, sprak, t, tfri, versal } from "@/lib/texter";

const kr = (belopp: number) => visaPris({ belopp, valuta: "SEK" });
const dagtext = (d: string) => visaKortDag(new Date(`${d}T12:00:00`));

export default function Hyllskon() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const ljus = useLjus();
  const { width } = useWindowDimensions();
  const sko = useKund().hylla.find((s) => s.id === id);
  if (!sko) return <Skarm><Topprad /></Skarm>;

  const dag = idag();
  const vard = behover(sko, dag);
  const perGang = kostnadPerGang(sko);
  const iDag = sko.burna.includes(dag);
  const ur = finnSko(sko.handle);
  const taBort = () => {
    const bort = () => { taBortFoto(sko.foto); router.back(); taBortHyllsko(sko.id); };
    if (process.env.EXPO_OS === "web") return bort();
    Alert.alert(t("hyllan.sakert", { namn: sko.namn }), undefined, [{ text: t("gemensamt.avbryt"), style: "cancel" }, { text: t("gemensamt.taBort"), style: "destructive", onPress: bort }]);
  };
  const rader: [string, string][] = [
    ...(sko.eu ? [[t("passning.storlek"), skrivTal(sko.eu)] as [string, string]] : []),
    [t("hyllan.material"), tfri(`material.${sko.material}`)],
    [t("app.hyllan.klarar"), versal(rada(sko.vader.map((v) => tfri(`vader.${v}`).toLowerCase())))],
  ];

  return (
    <Skarm>
      <Topprad />
      <Hyllbild sko={sko} bredd={width} hojd={width * 0.8} hel />
      <View style={stil.del}>
        <Text sort="rubrik">{sko.namn}</Text>
        {sko.paVag ? (
          <><Text sort="ingress">{t("hyllan.paVag")}</Text><Knapp onPress={() => andraHyllsko(sko.id, () => ({ paVag: false, tillagd: dag }))}>{t("hyllan.framme")}</Knapp></>
        ) : (
          <>
            <View style={{ gap: 4 }}>
              <Text sort="ingress">{t("hyllan.burna", { antal: sko.burna.length })}.{perGang !== null ? ` ${versal(t("hyllan.perGang", { pris: kr(perGang) }))}.` : ""}</Text>
              <Text farg="tyst">{[sko.pris !== null && `${t("app.hyllan.kop", { pris: kr(sko.pris) })}.`, sko.burna.length > 0 && !iDag && `${t("app.hyllan.senast", { dag: dagtext(sko.burna.at(-1)!) })}.`].filter(Boolean).join(" ")}</Text>
            </View>
            {iDag ? (
              <View style={stil.klart}><Text sort="stark" accessibilityLiveRegion="polite">{t("hyllan.idagKlar")}</Text><Knapp sort="text" onPress={() => angraTaPa(sko.id)}>{t("hyllan.angraIdag")}</Knapp></View>
            ) : <Knapp onPress={() => { taPa(sko.id); kannKlart(); }}>{t("dagens.tagPa")}</Knapp>}
            <View style={[stil.vard, { backgroundColor: ljus.yta }]}>
              <Text sort="stark">{vard ? t(`hyllan.vard.${vard}`) : t("hyllan.bra")}</Text>
              {vard && <Text sort="liten">{exempelvard.find((v) => v.handle === vard)?.varfor[sprak]}</Text>}
              {vard && <Knapp sort="ram" onPress={() => andraHyllsko(sko.id, () => ({ vardad: dag }))}>{t("hyllan.skott")}</Knapp>}
              {sko.vardad && <Text sort="liten" farg="tyst">{t("app.hyllan.vard")}: {dagtext(sko.vardad)}.</Text>}
            </View>
          </>
        )}
        <Uppgifter rader={rader} />
        {ur && <Knapp sort="text" lank onPress={() => router.push({ pathname: "/sko/[handle]", params: { handle: ur.handle } })}>{t("hyllan.tillSkon")}</Knapp>}
        <Knapp sort="text" farg="fel" onPress={taBort}>{t("hyllan.taBort")}</Knapp>
      </View>
    </Skarm>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 18, paddingTop: 20 },
  klart: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 16, minHeight: 52 },
  vard: { padding: 16, gap: 12 },
});
