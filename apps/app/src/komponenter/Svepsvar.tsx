import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useFotpass, useGillade, useSvep } from "@/lib/kund";
import { useSkor } from "@/lib/skor";
import { smak } from "@/lib/smak";
import { badaGillade, type Omgang } from "@/lib/svep";
import { rada, sprak, t, versal } from "@/lib/texter";
import { Knapp } from "./Knapp";
import { SIDA, Skarm } from "./Skarm";
import { Skorad } from "./Skorad";
import { Text } from "./Text";
import { Topprad } from "./Topprad";

/** Efter sista kortet: smaken i ord och skorna man gillade, med storleken som sitter. */
export function Svepsvar({ omgang, borja, angra }: { omgang: Omgang; borja: (tva: boolean) => void; angra?: () => void }) {
  const router = useRouter();
  const skor = useSkor();
  const pass = useFotpass();
  const svep = useSvep();
  const handles = useGillade();
  const gillade = handles.flatMap((h) => skor.find((s) => s.handle === h) ?? []);
  const bort = skor.filter((s) => svep.some((x) => x.handle === s.handle && !x.ja));
  const { ord, helst } = smak(gillade, bort);
  const bada = badaGillade(omgang);
  const visas = omgang.tva ? bada : gillade;
  const alla = omgang.tva ? omgang.hog.length : gillade.length + bort.length;
  const rubrik = omgang.tva ? t(bada.length ? "svep.badaRubrik" : "svep.ingaBada") : ord.length ? `${versal(rada(ord.map((o) => t(`svep.ord.${o}`))))}.` : t("svep.blandat");
  const text = omgang.tva ? t("svep.badaText", { antal: bada.length, alla }) : `${t("svep.smakText", { antal: gillade.length, alla })}${helst ? ` ${t(`svep.helst.${helst}`)}` : ""}`;

  return (
    <Skarm utanFlikar>
      <Topprad>{angra && <Knapp sort="text" onPress={angra}>{t("svep.angra")}</Knapp>}</Topprad>
      <View style={stil.del}>
        <Text sort="rubrik" accessibilityLiveRegion="polite">{!omgang.tva && !gillade.length ? t("svep.ingaGillade") : rubrik}</Text>
        <Text sort="ingress">{text}</Text>
        {visas.length === 0
          ? <Knapp onPress={() => borja(omgang.tva)}>{t("svep.omIgen")}</Knapp>
          : pass || omgang.tva
            ? <Knapp onPress={() => router.dismissTo({ pathname: "/", params: omgang.tva ? { visa: "alla", urval: bada.map((s) => s.handle).join() } : { visa: "gillade", urval: undefined } })}>{t("svep.tillButiken")}</Knapp>
            : <Knapp onPress={() => router.push("/fotpass")}>{t("svep.matSen")}</Knapp>}
      </View>
      {visas.length > 0 && (
        <View style={[stil.del, stil.lista]}>
          {visas.map((s) => <Skorad key={s.handle} sko={s} varfor={`${s.rubrik[sprak]}.`} />)}
          {!omgang.tva && <Text sort="liten" farg="tyst">{t("app.svep.kvar")}</Text>}
        </View>
      )}
      <View style={[stil.del, { gap: 0, paddingTop: 12 }]}>
        {visas.length > 0 && <Knapp sort="text" onPress={() => borja(omgang.tva)}>{t("svep.omIgen")}</Knapp>}
        <Knapp sort="text" onPress={() => borja(!omgang.tva)}>{t(omgang.tva ? "svep.sjalv" : "svep.tva")}</Knapp>
      </View>
    </Skarm>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 16, paddingTop: 8 },
  lista: { gap: 24, paddingTop: 28 },
});
