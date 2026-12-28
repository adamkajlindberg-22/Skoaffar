import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Falt } from "@/komponenter/Falt";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Val } from "@/komponenter/Val";
import { scener } from "@/lib/bilder";
import { visaPris } from "@/lib/form";
import { kannVal } from "@/lib/kann";
import { useHylla, type Hyllsko } from "@/lib/kund";
import { lagsko, raknaLagning, skadegrupper, skador, vidareFran, type Skada } from "@/lib/lagning";
import { t } from "@/lib/texter";

const grupper = Object.entries(skadegrupper) as [keyof typeof skadegrupper, readonly Skada[]][];

/** Laga. Vad som går att rädda, vem som gör det, och om det är värt pengarna. */
export default function Laga() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const hylla = useHylla();
  const [skada, sattSkada] = useState<Skada>("klack");
  const [vald, sattVald] = useState(id);
  const sko = lagsko(hylla, vald);
  const grupp = grupper.find(([, alla]) => alla.includes(skada))![0];
  const vidare = vidareFran[skada];

  return (
    <Skarm>
      <Topprad />
      <View style={stil.topp}><Text sort="rubrik">{t("laga.rubrik")}</Text></View>
      <Bild source={scener.verkstad} style={{ width, height: width * 0.5 }} accessible={false} />
      <View style={stil.del}>
        <View style={stil.grupp}>
          <Text sort="stark">{t("laga.var")}</Text>
          <Val etikett={t("laga.var")} val={grupper.map(([g]) => [g, t(`laga.grupp.${g}`)] as const)} valda={[grupp]} valj={(g) => { kannVal(); if (g !== grupp) sattSkada(skadegrupper[g][0]); }} />
        </View>
        <View style={stil.grupp}>
          <Text sort="stark">{t("laga.vad")}</Text>
          <Val etikett={t("laga.vad")} val={(skadegrupper[grupp] as readonly Skada[]).map((s) => [s, t(`laga.skada.${s}.namn`)] as const)} valda={[skada]} valj={(s) => { kannVal(); sattSkada(s); }} />
        </View>
        <View style={{ gap: 10 }} accessibilityLiveRegion="polite">
          <Text sort="mellan">{t(`laga.dom.${skador[skada]}`)}</Text>
          <Text sort="ingress">{t(`laga.skada.${skada}.gor`)}</Text>
          <Text>{t(`laga.skada.${skada}.nu`)}</Text>
        </View>
        {vidare && <Knapp sort="text" lank onPress={() => router.push(vidare === "halen" || vidare === "framfot" ? { pathname: "/hyllan/snorning", params: { var: vidare } } : { pathname: "/hyllan/vard", params: { gor: vidare, material: vidare === "skolj" ? "gummi" : "lader" } })}>{t(`laga.${vidare}`)}</Knapp>}
        {sko && skador[skada] !== "sjalv" && <Vart sko={sko} alla={hylla.filter((s) => !s.paVag)} valj={sattVald} />}
      </View>
    </Skarm>
  );
}

/** Skomakarens pris mot vad skorna har kostat per gång hittills. */
function Vart({ sko, alla, valj }: { sko: Hyllsko; alla: readonly Hyllsko[]; valj: (id: string) => void }) {
  const ljus = useLjus();
  const [pris, sattPris] = useState("");
  const { perGang, ganger, fel } = raknaLagning(pris, sko);
  return (
    <View style={[stil.vart, { backgroundColor: ljus.yta }]}>
      <Text sort="mellan">{t("laga.vart.rubrik")}</Text>
      <Text>{t("laga.vart.text")}</Text>
      {alla.length > 1 && (
        <View style={stil.grupp}>
          <Text sort="stark">{t("laga.vart.vilka")}</Text>
          <Val etikett={t("laga.vart.vilka")} val={alla.map((s) => [s.id, s.namn] as const)} valda={[sko.id]} valj={(v) => { kannVal(); valj(v); }} />
        </View>
      )}
      {perGang === null
        ? <Text>{t("laga.vart.saknas")}</Text>
        : <Falt etikett={t("laga.vart.pris")} enhet="kr" keyboardType="number-pad" inputMode="numeric" maxLength={8} value={pris} onChangeText={sattPris} fel={fel ? t("app.hyllan.prisFel") : null} />}
      {ganger !== null && perGang !== null && <Text sort="stark" accessibilityLiveRegion="polite">{t("laga.vart.svar", { antal: ganger, pris: visaPris({ belopp: perGang, valuta: "SEK" }) })}</Text>}
    </View>
  );
}

const stil = StyleSheet.create({
  topp: { paddingHorizontal: SIDA, paddingBottom: 18 },
  del: { paddingHorizontal: SIDA, paddingTop: 22, gap: 24 },
  grupp: { gap: 10 },
  vart: { marginHorizontal: -SIDA, paddingHorizontal: SIDA, paddingVertical: 22, gap: 16 },
});
