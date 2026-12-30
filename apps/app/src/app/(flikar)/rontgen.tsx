import { ovanform } from "@kardua/design";
import { langstaFoten } from "@kardua/passform";
import { blanda, type Sko } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Domtext } from "@/komponenter/Dom";
import { Knapp } from "@/komponenter/Knapp";
import { Ljus, useLjus } from "@/komponenter/Ljus";
import { Sedan } from "@/komponenter/Sedan";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Storlekar } from "@/komponenter/Storlekar";
import { Text } from "@/komponenter/Text";
import { Tryck } from "@/komponenter/Tryck";
import { Uppifran } from "@/komponenter/Uppifran";
import { useFotpass } from "@/lib/kund";
import { langdrad, sakerhet } from "@/lib/fotmatt";
import { kannVal } from "@/lib/kann";
import { basta, exempelfot, harMatt, mattFor, narmast } from "@/lib/passa";
import { useSkor } from "@/lib/skor";
import { t } from "@/lib/texter";
import { medSkor } from "@/komponenter/Butiken";

export default medSkor(Rontgen, true);
function Rontgen() {
  return <Ljus namn="rontgen"><Rontgenskarm /></Ljus>;
}

/** Foten i skon uppifrån, i samma skala, med tårna uppåt. Bara skor med riktiga innermått får vara med. */
function Rontgenskarm() {
  const router = useRouter();
  const { width, height, fontScale } = useWindowDimensions();
  const pass = useFotpass();
  const alla = blanda(useSkor());
  const skor = alla.filter(harMatt);
  const [handle, valjSko] = useState<string | null>(null);
  const [vald, valjStorlek] = useState<number | null>(null);
  const par = pass?.par ?? exempelfot;
  /* Nya mått ger ett nytt förslag. Annars står storleken kvar från den förra foten. */
  const [forraPar, sattForra] = useState(par);
  if (forraPar !== par) { sattForra(par); valjStorlek(null); }
  const sko = skor.find((s) => s.handle === handle) ?? skor[0];
  if (!sko) {
    return (
      <Skarm ljusStatus style={stil.del}>
        <Text sort="mellan">{t("rontgen.rubrik")}</Text>
        <Text>{t("app.rontgen.inga")}</Text>
        <Knapp onPress={() => router.navigate("/")}>{t("app.sidan.hem")}</Knapp>
      </Skarm>
    );
  }
  const forslag = basta(sko, par, { slut: true });
  const storlek = sko.storlekar.find((s) => s.eu === vald) ?? narmast(sko, par);
  /* Måttet står till höger om skon och ska få plats där, även på en smal telefon. */
  const plats = ((width / 2 - 16 - 84 * Math.min(fontScale, 1.2)) / 0.67) * 2.5;
  const saknas = alla.length - skor.length;
  const tillSkon = () => router.push({ pathname: "/sko/[handle]", params: { handle: sko.handle, storlek: String(storlek.eu) } });
  const mat = () => router.push({ pathname: "/fotpass", params: { fran: "skon" } });

  return (
    <Skarm ljusStatus>
      <View style={stil.topp}><Text sort="mellan">{t("rontgen.rubrik")}</Text></View>
      <Skoval skor={skor} vald={sko.handle} valj={(h) => { valjSko(h); valjStorlek(null); }} />
      <View style={stil.bild}>
        <Uppifran fot={langstaFoten(par).fot.langd} sko={mattFor(storlek).inreLangd} storlek={storlek.eu} langd={Math.min(470, plats, Math.max(320, height * 0.4))} staende matt form={ovanform(sko.typ, sko.material.ovandel)} />
      </View>
      <Storlekar key={sko.handle} sko={sko} eu={storlek.eu} valj={valjStorlek} sitter={forslag?.passning === "sitter" ? forslag.storlek.eu : null} rad />
      <View style={stil.del}>
        <Domtext sko={sko} storlek={storlek} par={par} exempel={!pass} />
        {pass ? (
          <>
            <Knapp onPress={tillSkon}>{t("rontgen.tillSkon", { namn: sko.namn })}</Knapp>
            <View>
              <Text>{langdrad(pass.par)}</Text>
              <Text sort="liten" farg="tyst">{sakerhet(pass.par)}</Text>
              <Knapp sort="text" onPress={mat}>{t("fotpasset.matOm")}</Knapp>
            </View>
          </>
        ) : (
          <View style={{ gap: 4 }}>
            <Knapp onPress={mat}>{t("rontgen.mat")}</Knapp>
            <Knapp sort="text" lank onPress={tillSkon}>{t("rontgen.tillSkon", { namn: sko.namn })}</Knapp>
          </View>
        )}
        {saknas > 0 && <Text sort="liten" farg="tyst">{t("app.rontgen.saknas", { antal: saknas })}</Text>}
        <Text sort="liten" farg="tyst">{t("rontgen.ansvar")}</Text>
      </View>
      <Sedan fran="rontgen" />
    </Skarm>
  );
}

function Skoval({ skor, vald, valj }: { skor: readonly Sko[]; vald: string; valj: (handle: string) => void }) {
  const ljus = useLjus();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={stil.skoval} accessibilityRole="radiogroup" accessibilityLabel={t("rontgen.valjSko")}>
      {skor.map((s) => {
        const ar = s.handle === vald;
        return (
          <Tryck key={s.handle} accessibilityRole="radio" accessibilityState={{ checked: ar }} aria-checked={ar} onPress={() => { if (!ar) kannVal(); valj(s.handle); }} style={[stil.sko, { borderBottomColor: ar ? ljus.text : "transparent" }]}>
            <Text sort="knapp" farg={ar ? "text" : "tyst"}>{s.namn}</Text>
          </Tryck>
        );
      })}
    </ScrollView>
  );
}

const stil = StyleSheet.create({
  topp: { minHeight: 44, justifyContent: "center", paddingHorizontal: SIDA },
  skoval: { paddingHorizontal: SIDA, gap: 24 },
  sko: { minHeight: 48, justifyContent: "center", borderBottomWidth: 3 },
  bild: { alignItems: "center", paddingVertical: 12 },
  del: { paddingHorizontal: SIDA, paddingTop: 12, gap: 20 },
});
