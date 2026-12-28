import type { Skotyp } from "@kardua/passform";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { fotUrSko, mattsatta, skotyper, type Satt } from "@/lib/fotmatt";
import { sparaFotpass, useHylla } from "@/lib/kund";
import { useSkor } from "@/lib/skor";
import { skrivTal, t } from "@/lib/texter";
import { Falt } from "./Falt";
import { Knapp } from "./Knapp";
import { SIDA } from "./Skarm";
import { Text } from "./Text";
import { Val } from "./Val";

const satten: readonly Satt[] = ["tajt", "sitter", "rymlig"];

/** Fotens längd ur en sko som redan sitter bra, helst mätt på innersulan. Osäkrare än linjalen, och det står där. */
export function Skomatt({ klart, medLinjal }: { klart: () => void; medLinjal: () => void }) {
  const mina = mattsatta(useHylla(), useSkor());
  const [handle, sattHandle] = useState("");
  const [typ, sattTyp] = useState<Skotyp>("sneaker");
  const [eu, sattEu] = useState("");
  const [inner, sattInner] = useState("");
  const [satt, sattSatt] = useState<Satt>("sitter");
  const [provat, sattProvat] = useState(false);
  const sko = mina.find((m) => m.sko.handle === handle)?.sko ?? null;
  const svar = fotUrSko({ sko, typ, eu, inner, satt });
  const fel = provat ? svar.fel : null;
  const franInner = !sko && inner.trim() !== "";
  const valj = (h: string) => {
    const storlek = mina.find((m) => m.sko.handle === h)?.eu;
    sattHandle(h);
    sattEu(storlek ? skrivTal(storlek) : "");
    sattProvat(false);
  };
  const spara = () => {
    sattProvat(true);
    if (!svar.fot) return;
    sparaFotpass({ vanster: svar.fot, hoger: svar.fot, metod: "sko" });
    klart();
  };
  return (
    <View style={stil.del}>
      <Text sort="rubrik">{t("fotpasset.sko.rubrik")}</Text>
      {mina.length > 0 && (
        <View style={stil.grupp}>
          <Text sort="stark">{t("fotpasset.sko.vilken")}</Text>
          <Val etikett={t("fotpasset.sko.vilken")} val={[["", t("fotpasset.sko.annan")], ...mina.map(({ sko: s }) => [s.handle, `Kardua ${s.namn}`] as const)]} valda={[handle]} valj={valj} />
        </View>
      )}
      {!sko && (
        <>
          <View style={stil.grupp}>
            <Text sort="stark">{t("fotpasset.typ")}</Text>
            <Val etikett={t("fotpasset.typ")} val={skotyper.map((s) => [s, t(`skotyp.${s}`)] as const)} valda={[typ]} valj={sattTyp} />
          </View>
          <Falt etikett={t("fotpasset.sko.inner")} hjalp={franInner && svar.fot ? t("fotpasset.sko.harInner", { mm: svar.fot.fel }) : t("fotpasset.sko.innerHjalp")} fel={fel === "inner" ? t("fotpasset.sko.innerFel") : null} enhet="mm" keyboardType="decimal-pad" inputMode="decimal" maxLength={5} value={inner} onChangeText={sattInner} />
        </>
      )}
      {!franInner && <Falt etikett={t(sko ? "fotpasset.sko.storlek" : "fotpasset.sko.eller")} hjalp={t(sko ? "fotpasset.sko.harMatt" : "fotpasset.sko.saknarMatt")} fel={fel === "storlek" ? t("fotpasset.sko.fel") : null} keyboardType="decimal-pad" inputMode="decimal" maxLength={4} value={eu} onChangeText={sattEu} />}
      <View style={stil.grupp}>
        <Text sort="stark">{t("fotpasset.sko.satt")}</Text>
        <Val etikett={t("fotpasset.sko.satt")} val={satten.map((s) => [s, t(`fotpasset.sko.${s}`)] as const)} valda={[satt]} valj={sattSatt} />
      </View>
      <Knapp onPress={spara}>{t("app.fotpass.se")}</Knapp>
      <Knapp sort="text" onPress={medLinjal}>{t("fotpasset.matIstallet")}</Knapp>
      <Text sort="liten" farg="tyst">{t("app.fotpass.sparas")}</Text>
    </View>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 22, paddingTop: 8 },
  grupp: { gap: 10 },
});
