import { antalGanger, behover, gaIn, kostnadPerGang, oppetKop } from "@kardua/passform";
import { exempelvard } from "@kardua/shopify";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Linking, StyleSheet, useWindowDimensions, View } from "react-native";
import { Dagar } from "@/komponenter/Dagar";
import { Hyllbild } from "@/komponenter/Hyllbild";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { Oppetkop } from "@/komponenter/Oppetkop";
import { Saknas } from "@/komponenter/Saknas";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Uppgifter } from "@/komponenter/Uppgifter";
import { Verktygsrad } from "@/komponenter/Verktygsrad";
import { avbokaRetur } from "@/lib/avisering";
import { idag, somDatum } from "@/lib/datum";
import { visaKortDag, visaPris } from "@/lib/form";
import { taBortFoto } from "@/lib/foto";
import { kannKlart } from "@/lib/kann";
import { andraHyllsko, angraTaPa, framme, taBortHyllsko, taPa, useHylla, useHyllsko } from "@/lib/kund";
import { snorad } from "@/lib/passa";
import { finnSko } from "@/lib/skor";
import { rada, skrivTal, sprak, t, tfri, versal } from "@/lib/texter";
import { sidlank } from "@/lib/sajten";

/** Sorterna som har snören. Om en egen sko vet vi inte, så där visas vägen ändå. */
const kr = (belopp: number) => visaPris({ belopp, valuta: "SEK" });
const dagtext = (d: string) => visaKortDag(somDatum(d));

export default function Hyllskon() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const ljus = useLjus();
  const { width } = useWindowDimensions();
  const nu = useHyllsko(id);
  const hylla = useHylla();
  /* Tas skon bort visas den ändå tills skärmen har glidit undan. */
  const [forst] = useState(nu);
  const sko = nu ?? forst;
  if (!sko) return <Saknas />;

  const dag = idag();
  const vard = behover(sko, dag);
  const ingang = gaIn(sko, dag);
  const perGang = kostnadPerGang(sko);
  const iDag = sko.burna.includes(dag);
  const ur = finnSko(sko.handle);
  const visaHur = () => router.push({ pathname: "/hyllan/vard", params: { id: sko.id } });
  const prova = () => router.push({ pathname: "/hyllan/prova", params: { id: sko.id } });
  const taBort = () => {
    const bort = () => { avbokaRetur(sko.id).catch(() => {}); taBortFoto(sko.foto); router.back(); taBortHyllsko(sko.id); };
    if (process.env.EXPO_OS === "web") return bort();
    Alert.alert(t("hyllan.sakert", { namn: sko.namn }), undefined, [{ text: t("gemensamt.avbryt"), style: "cancel" }, { text: t("gemensamt.taBort"), style: "destructive", onPress: bort }]);
  };
  const rader: [string, string][] = [
    ...(sko.eu ? [[t("passning.storlek"), skrivTal(sko.eu)] as [string, string]] : []),
    ...(sko.svar ? [[t("hyllan.hurSatt"), t(`hyllan.svar.${sko.svar}`)] as [string, string]] : []),
    [t("hyllan.material"), tfri(`material.${sko.material}`)],
    [t("app.hyllan.klarar"), versal(rada(sko.vader.map((v) => tfri(`vader.${v}`).toLowerCase())))],
  ];

  return (
    <Skarm>
      <Topprad />
      <Hyllbild sko={sko} bredd={width} hojd={width * 0.8} hel />
      <View style={stil.del}>
        <Text sort={sko.namn.length > 34 ? "mellan" : "rubrik"} accessibilityRole="header">{sko.namn}</Text>
        <Oppetkop sko={sko} />
        {ingang && <View style={{ gap: 4 }}><Text sort="stark">{t("hyllan.gaIn.rubrik")}</Text><Text>{t(`hyllan.gaIn.${ingang}`)}{oppetKop(sko, dag) ? ` ${t("hyllan.gaIn.skaver")}` : ""}</Text></View>}
        {sko.paVag ? (
          <><Text sort="ingress">{t("hyllan.paVag")}</Text><Knapp onPress={prova}>{t("hyllan.prova")}</Knapp><Knapp sort="text" onPress={() => andraHyllsko(sko.id, () => framme(dag))}>{t("hyllan.framme")}</Knapp></>
        ) : (
          <>
            <View style={{ gap: 4 }}>
              <Text sort="ingress">{t("hyllan.burna", { antal: antalGanger(sko) })}.{perGang !== null ? ` ${versal(t("hyllan.perGang", { pris: kr(perGang) }))}.` : ""}</Text>
              <Text farg="tyst">{[sko.pris !== null && `${t("app.hyllan.kop", { pris: kr(sko.pris) })}.`, sko.burna.length > 0 && !iDag && `${t("app.hyllan.senast", { dag: dagtext(sko.burna.at(-1)!) })}.`].filter(Boolean).join(" ")}</Text>
            </View>
            {iDag ? (
              <View style={stil.klart}><Text sort="stark" accessibilityLiveRegion="polite">{t("hyllan.idagKlar")}</Text><Knapp sort="text" onPress={() => angraTaPa(sko.id)}>{t("hyllan.angraIdag")}</Knapp></View>
            ) : <Knapp onPress={() => { taPa(sko.id); avbokaRetur(sko.id).catch(() => {}); kannKlart(); }}>{t("dagens.tagPa")}</Knapp>}
            <Dagar sko={sko} hylla={hylla} />
            <View style={[stil.vard, { backgroundColor: ljus.yta }]}>
              <Text sort="stark">{vard ? t(`hyllan.vard.${vard}`) : t("hyllan.bra")}</Text>
              {vard && <Text sort="liten">{exempelvard.find((v) => v.handle === vard)?.varfor[sprak]}</Text>}
              {vard && <Knapp sort="ram" onPress={visaHur}>{t("hyllan.seHur")}</Knapp>}
              {vard && <Knapp sort="text" onPress={() => { andraHyllsko(sko.id, () => ({ vardad: dag })); kannKlart(); }}>{t("hyllan.skott")}</Knapp>}
              {!vard && <Knapp sort="text" onPress={visaHur}>{t("app.hyllan.saSkoter")}</Knapp>}
              {sko.vardad && <Text sort="liten" farg="tyst">{t("app.hyllan.vard")}: {dagtext(sko.vardad)}.</Text>}
            </View>
          </>
        )}
        {!sko.paVag && (
          <View>
            <Verktygsrad namn="provrundan" gor={prova} />
            {(!ur || snorad(ur)) && <Verktygsrad namn="snorningen" gor={() => router.push("/hyllan/snorning")} />}
            <Verktygsrad namn="laga" gor={() => router.push({ pathname: "/hyllan/laga", params: { id: sko.id } })} />
          </View>
        )}
        <Uppgifter rader={rader} />
        <Knapp sort="text" etikett={t("hyllan.andraRubrik", { namn: sko.namn })} onPress={() => router.push({ pathname: "/hyllan/andra", params: { id: sko.id } })}>{t("hyllan.andra")}</Knapp>
        {sko.kom && sidlank("reklamation") && <Knapp sort="text" lank onPress={() => void Linking.openURL(sidlank(oppetKop(sko, dag) ? "angra" : "reklamation")!)}>{t(oppetKop(sko, dag) ? "konto.angra" : "konto.reklamera")}</Knapp>}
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
