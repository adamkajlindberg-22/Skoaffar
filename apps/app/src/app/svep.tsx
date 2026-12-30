import { farger } from "@kardua/design";
import { useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bild } from "@/komponenter/Bild";
import { Knapp } from "@/komponenter/Knapp";
import { Ljus } from "@/komponenter/Ljus";
import { SIDA, Statusrad } from "@/komponenter/Skarm";
import { Svepkort } from "@/komponenter/Svepkort";
import { Svepsvar } from "@/komponenter/Svepsvar";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { scener } from "@/lib/bilder";
import { kannSvep } from "@/lib/kann";
import { svaraSvep, useSvep } from "@/lib/kund";
import { useSkor } from "@/lib/skor";
import { allaKort, angra, fas, lamnaOver, mina, nyaKort, svara, type Omgang } from "@/lib/svep";
import { t } from "@/lib/texter";
import { medSkor } from "@/komponenter/Butiken";

/** Svep. Korten ligger på gatan. Höger för gilla, vänster för nästa, själv eller två tillsammans. */
export default medSkor(Svep);
function Svep() {
  const skor = useSkor();
  const svep = useSvep();
  /* Svaren som fanns innan omgången började, så att ångra kan lägga tillbaka dem. */
  const [fore, sattFore] = useState(svep);
  const [omgang, satt] = useState<Omgang>(() => nyaKort(skor, svep));
  const borja = (o: Omgang) => { sattFore(svep); satt(o); };

  const svaret = (ja: boolean) => {
    const sko = omgang.hog[mina(omgang).length];
    if (!sko) return;
    kannSvep();
    /* Sparas direkt, så att inget försvinner om man slutar mitt i. Den andra personens svar är bara till låns. */
    if (!omgang.person) svaraSvep(sko.handle, ja);
    satt(svara(omgang, ja));
  };
  const tillbaka = () => {
    const sko = omgang.hog[mina(omgang).length - 1];
    if (!sko) return;
    kannSvep();
    if (!omgang.person) svaraSvep(sko.handle, fore.find((s) => s.handle === sko.handle)?.ja ?? null);
    satt(angra(omgang));
  };

  if (fas(omgang) === "klar") return <Svepsvar omgang={omgang} angra={mina(omgang).length ? tillbaka : undefined} borja={(tva) => borja(allaKort(skor, tva))} />;
  return (
    <Ljus namn="rontgen">
      <View style={stil.gata}>
        <Statusrad ljus />
        <Bild source={scener.gata} style={StyleSheet.absoluteFill} accessible={false} />
        <View style={[StyleSheet.absoluteFill, stil.dampat]} />
        {fas(omgang) === "byt"
          ? <Byt vidare={() => satt(lamnaOver(omgang))} angra={tillbaka} />
          : <Bord omgang={omgang} svara={svaret} angra={tillbaka} tva={() => borja(allaKort(skor, true))} />}
      </View>
    </Ljus>
  );
}

function Bord({ omgang, svara, angra, tva }: { omgang: Omgang; svara: (ja: boolean) => void; angra: () => void; tva: () => void }) {
  const { width, height } = useWindowDimensions();
  const kant = useSafeAreaInsets();
  const svar = mina(omgang);
  const nu = svar.length;
  /* Kortet är så stort som det får bli utan att knapparna hamnar under skärmens kant. */
  const sida = Math.round(Math.max(220, Math.min(width - SIDA * 2 - 16, height - kant.top - kant.bottom - 390)));
  return (
    <ScrollView contentContainerStyle={[stil.bord, { paddingTop: kant.top + 12, paddingBottom: kant.bottom + 12 }]} alwaysBounceVertical={false}>
      <Topprad>
        <Text sort="liten" accessibilityLiveRegion="polite">{omgang.tva ? `${t(omgang.person ? "svep.person2" : "svep.person1")}, ` : ""}{t("svep.raknare", { nu: nu + 1, alla: omgang.hog.length })}</Text>
      </Topprad>
      <View style={stil.del}><Text sort="rubrik">{t("svep.rubrik")}</Text></View>
      <View style={stil.hog}>
        <View style={{ width: sida }}>
          {omgang.hog.map((sko, i) => (i < nu - 1 || i > nu + 1 ? null : (
            /* Nyckeln följer med personen, annars kommer den förstas kort flygande in till den andra. */
            <Svepkort key={`${omgang.person}${sko.handle}`} sko={sko} sida={sida} bredd={width} lage={i === nu ? "nu" : i < nu ? "borta" : "under"} ja={svar[i] ?? false} svara={svara} />
          )))}
        </View>
      </View>
      <View style={[stil.del, { gap: 4 }]}>
        <View style={stil.knappar}>
          <Knapp sort="ram" style={stil.halv} onPress={() => svara(false)}>{t("svep.nasta")}</Knapp>
          <Knapp style={stil.halv} onPress={() => svara(true)}>{t("svep.gilla")}</Knapp>
        </View>
        <View style={stil.mitt}>
          {nu > 0 ? <Knapp sort="text" onPress={angra}>{t("svep.angra")}</Knapp> : !omgang.tva && <Knapp sort="text" onPress={tva}>{t("svep.tva")}</Knapp>}
        </View>
      </View>
    </ScrollView>
  );
}

function Byt({ vidare, angra }: { vidare: () => void; angra: () => void }) {
  const kant = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={[stil.bord, { paddingTop: kant.top + 12, paddingBottom: kant.bottom + 32 }]} alwaysBounceVertical={false}>
      <Topprad />
      <View style={[stil.del, { gap: 16, marginTop: "auto" }]}>
        <Text sort="hero">{t("svep.lamnaOver")}</Text>
        <Text sort="ingress">{t("svep.lamnaText")}</Text>
        <Knapp onPress={vidare}>{t("svep.minTur")}</Knapp>
        <Knapp sort="text" onPress={angra}>{t("svep.angra")}</Knapp>
      </View>
    </ScrollView>
  );
}

const stil = StyleSheet.create({
  gata: { flex: 1, backgroundColor: farger.natt, overflow: "hidden" },
  dampat: { backgroundColor: farger.natt, opacity: 0.6 },
  bord: { flexGrow: 1 },
  del: { paddingHorizontal: SIDA },
  hog: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingVertical: 20 },
  knappar: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  halv: { flexGrow: 1, flexBasis: 130 },
  mitt: { alignItems: "center", minHeight: 48 },
});
