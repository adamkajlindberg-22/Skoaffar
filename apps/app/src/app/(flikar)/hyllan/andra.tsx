import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Falt } from "@/komponenter/Falt";
import { Knapp } from "@/komponenter/Knapp";
import { Saknas } from "@/komponenter/Saknas";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { tolkaGanger, tolkaPris, tolkaStorlek } from "@/lib/form";
import { kannKlart } from "@/lib/kann";
import { andraHyllsko, useHyllsko, type Hyllsko } from "@/lib/kund";
import { skrivTal, t } from "@/lib/texter";

export default function Andra() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sko = useHyllsko(id);
  if (!sko) return <Saknas />;
  return (
    <Skarm>
      <Topprad />
      <Uppgifterna key={sko.id} sko={sko} />
    </Skarm>
  );
}

function Uppgifterna({ sko }: { sko: Hyllsko }) {
  const router = useRouter();
  const [namn, sattNamn] = useState(sko.namn);
  const [storlek, sattStorlek] = useState(sko.eu === null ? "" : skrivTal(sko.eu));
  const [pris, sattPris] = useState(String(sko.pris ?? ""));
  const [forut, sattForut] = useState(String(sko.forut || ""));
  const [provat, sattProvat] = useState(false);
  const kronor = tolkaPris(pris);
  const ganger = tolkaGanger(forut);
  const matt = tolkaStorlek(storlek);
  const spara = () => {
    sattProvat(true);
    if (!namn.trim() || !matt.ok || !kronor.ok || !ganger.ok) return;
    andraHyllsko(sko.id, () => ({ namn: namn.trim(), eu: matt.eu, pris: kronor.kronor, forut: ganger.antal }));
    kannKlart();
    router.back();
  };
  return (
    <View style={stil.del}>
      <Text sort="rubrik">{t("hyllan.andraRubrik", { namn: sko.namn })}</Text>
      <Falt etikett={t("hyllan.namn")} value={namn} onChangeText={sattNamn} maxLength={40} fel={provat && !namn.trim() ? t("hyllan.namnFel") : null} />
      <Falt etikett={t("hyllan.storlekFalt")} hjalp={t("hyllan.storlekHjalp")} keyboardType="decimal-pad" inputMode="decimal" value={storlek} onChangeText={sattStorlek} maxLength={5} fel={provat && !matt.ok ? t("app.hyllan.storlekFel") : null} />
      <Falt etikett={t("hyllan.pris")} hjalp={t("hyllan.prisHjalp")} enhet="kr" keyboardType="number-pad" inputMode="numeric" value={pris} onChangeText={sattPris} maxLength={9} fel={provat && !kronor.ok ? t("app.hyllan.prisFel") : null} />
      <Falt etikett={t("hyllan.gangerForut")} hjalp={t("app.hyllan.forutHjalp", { antal: sko.burna.length })} keyboardType="number-pad" inputMode="numeric" value={forut} onChangeText={sattForut} maxLength={4} fel={provat && !ganger.ok ? t("app.hyllan.gangerFel") : null} />
      <Knapp onPress={spara}>{t("hyllan.andraSpara")}</Knapp>
    </View>
  );
}

const stil = StyleSheet.create({ del: { paddingHorizontal: SIDA, gap: 24 } });
