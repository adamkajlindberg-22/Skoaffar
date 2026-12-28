import { matfel, tolkaBredd, tolkaMatt, type Fot } from "@kardua/passform";
import { useRef, useState } from "react";
import { StyleSheet, useWindowDimensions, View, type TextInputInstance } from "react-native";
import { sparaFotpass, useFotpass } from "@/lib/kund";
import { t } from "@/lib/texter";
import { Falt } from "./Falt";
import { Knapp } from "./Knapp";
import { Mattbild } from "./Mattbild";
import { SIDA } from "./Skarm";
import { Text } from "./Text";

/** Skiljer fötterna mer än så är det nästan alltid ett mätfel. */
const STORSTA_SKILLNAD = 15;
const langdfel = (s: ReturnType<typeof tolkaMatt>) => (s.ok ? null : t(`fotpasset.fel.${s.fel}`));
const breddfel = (s: ReturnType<typeof tolkaBredd>) => (s.ok ? null : t("fotpasset.fel.bredd"));
const fot = (langd: number, bredd: number | null): Fot => ({ langd, fel: matfel.linjal, ...(bredd === null ? null : { bredd }) });
const falt = { keyboardType: "decimal-pad", inputMode: "decimal", enhet: "mm", maxLength: 5 } as const;

/** Längden på båda fötterna, och bredden för den som vill. */
export function Matning({ klart }: { klart: () => void }) {
  const { width, fontScale } = useWindowDimensions();
  const bredvid = fontScale <= 1.4;
  const sparat = useFotpass()?.par;
  /* Ett mått som är räknat från en sko får inte stå i fälten som om det kom från linjalen. */
  const par = sparat?.metod === "linjal" ? sparat : undefined;
  const hoger = useRef<TextInputInstance>(null);
  const hogerBredd = useRef<TextInputInstance>(null);
  const [v, sattV] = useState(String(par?.vanster.langd ?? ""));
  const [h, sattH] = useState(String(par?.hoger.langd ?? ""));
  const [vb, sattVb] = useState(String(par?.vanster.bredd ?? ""));
  const [hb, sattHb] = useState(String(par?.hoger.bredd ?? ""));
  const [medBredd, sattMedBredd] = useState(vb !== "" || hb !== "");
  const [provat, sattProvat] = useState(false);
  const [vl, hl, vbr, hbr] = [tolkaMatt(v), tolkaMatt(h), tolkaBredd(vb), tolkaBredd(hb)];
  const skillnad = vl.ok && hl.ok ? Math.abs(vl.mm - hl.mm) : 0;

  const spara = () => {
    sattProvat(true);
    if (!vl.ok || !hl.ok || !vbr.ok || !hbr.ok || skillnad > STORSTA_SKILLNAD) return;
    sparaFotpass({ vanster: fot(vl.mm, vbr.mm), hoger: fot(hl.mm, hbr.mm), metod: "linjal" });
    klart();
  };
  const rad = { flexDirection: bredvid ? "row" : "column", gap: 20 } as const;
  const del = bredvid && stil.falt;
  return (
    <>
      <View style={stil.del}><Text sort="rubrik">{t("fotpasset.fraga.vanster")}</Text></View>
      <View style={{ marginVertical: 20 }}><Mattbild bredd={width} tvars={medBredd} /></View>
      <View style={stil.del}>
        <Text>{t("app.fotpass.bada")}</Text>
        <View style={rad}>
          <Falt {...falt} style={del} etikett={t("app.fotpass.vanster")} accessibilityLabel={t("fotpasset.falt.vanster")} value={v} onChangeText={sattV} fel={provat ? langdfel(vl) : null} placeholder="264" returnKeyType="next" onSubmitEditing={() => hoger.current?.focus()} />
          <Falt {...falt} ref={hoger} style={del} etikett={t("app.fotpass.hoger")} accessibilityLabel={t("fotpasset.falt.hoger")} value={h} onChangeText={sattH} fel={provat ? langdfel(hl) : null} placeholder="267" returnKeyType="done" onSubmitEditing={medBredd ? undefined : spara} />
        </View>
        {provat && skillnad > STORSTA_SKILLNAD ? <Text farg="fel" accessibilityRole="alert">{t("fotpasset.fel.olika", { mm: skillnad })}</Text> : <Text sort="liten" farg="tyst">{t("fotpasset.hjalp")}</Text>}
        {medBredd ? (
          <View style={{ gap: 12 }}>
            <Text sort="mellan">{t("fotpasset.bredd")}</Text>
            <Text sort="liten" farg="tyst">{t("fotpasset.breddHjalp")}</Text>
            <View style={rad}>
              <Falt {...falt} style={del} etikett={t("app.fotpass.vanster")} accessibilityLabel={t("app.fotpass.breddVanster")} value={vb} onChangeText={sattVb} fel={provat ? breddfel(vbr) : null} returnKeyType="next" onSubmitEditing={() => hogerBredd.current?.focus()} />
              <Falt {...falt} ref={hogerBredd} style={del} etikett={t("app.fotpass.hoger")} accessibilityLabel={t("app.fotpass.breddHoger")} value={hb} onChangeText={sattHb} fel={provat ? breddfel(hbr) : null} returnKeyType="done" onSubmitEditing={spara} />
            </View>
          </View>
        ) : (
          <View>
            <Knapp sort="text" onPress={() => sattMedBredd(true)}>{t("app.fotpass.matBredd")}</Knapp>
            <Text sort="liten" farg="tyst">{t("app.fotpass.breddVarfor")}</Text>
          </View>
        )}
        <Knapp onPress={spara}>{t("app.fotpass.se")}</Knapp>
        <Text sort="liten" farg="tyst">{t("app.fotpass.sparas")}</Text>
      </View>
    </>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 18, paddingTop: 8 },
  falt: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
});
