import { langstaFoten, matfel } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Domtext } from "@/komponenter/Dom";
import { Knapp } from "@/komponenter/Knapp";
import { Ljus, useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Storlekar } from "@/komponenter/Storlekar";
import { Text } from "@/komponenter/Text";
import { Tryck } from "@/komponenter/Tryck";
import { Uppifran } from "@/komponenter/Uppifran";
import { useFotpass } from "@/lib/kund";
import { kannVal } from "@/lib/kann";
import { basta, exempelfot, harMatt, mattFor } from "@/lib/passa";
import { useSkor } from "@/lib/skor";
import { t } from "@/lib/texter";

export default function Rontgen() {
  return <Ljus namn="rontgen"><Rontgenskarm /></Ljus>;
}

/** Foten i skon uppifrån, i samma skala, med tårna uppåt. Bara skor med riktiga innermått får vara med. */
function Rontgenskarm() {
  const router = useRouter();
  const { width, height, fontScale } = useWindowDimensions();
  const pass = useFotpass();
  const alla = useSkor();
  const skor = alla.filter(harMatt);
  const [handle, valjSko] = useState<string | null>(null);
  const [vald, valjStorlek] = useState<number | null>(null);
  const par = pass?.par ?? exempelfot;
  const sko = skor.find((s) => s.handle === handle) ?? skor[0];
  if (!sko) return <Skarm ljusStatus><Text style={{ paddingHorizontal: SIDA }}>{t("sokning.fel")}</Text></Skarm>;
  const forslag = basta(sko, par, { slut: true });
  const storlek = sko.storlekar.find((s) => s.eu === (vald ?? forslag?.storlek.eu)) ?? sko.storlekar[0]!;
  /* Måttet står till höger om skon och ska få plats där, även på en smal telefon. */
  const plats = ((width / 2 - 16 - 84 * Math.min(fontScale, 1.2)) / 0.67) * 2.5;
  const saknas = alla.length - skor.length;

  return (
    <Skarm ljusStatus>
      <View style={stil.topp}>
        <Text sort="mellan" style={stil.vaxer}>{t("rontgen.rubrik")}</Text>
        <Knapp sort="text" lank etikett={`${t("produkt.dagsljus")}. ${t("rontgen.tillSkon", { namn: sko.namn })}`} onPress={() => router.push({ pathname: "/sko/[handle]", params: { handle: sko.handle } })}>{t("produkt.dagsljus")}</Knapp>
      </View>
      <Skoval skor={skor} vald={sko.handle} valj={(h) => { valjSko(h); valjStorlek(null); }} />
      <View style={stil.bild}>
        <Uppifran fot={langstaFoten(par).fot.langd} sko={mattFor(storlek).inreLangd} storlek={storlek.eu} langd={Math.min(470, plats, Math.max(320, height * 0.4))} staende matt ritad={sko.typ !== "sneaker"} />
      </View>
      <Storlekar key={sko.handle} sko={sko} eu={storlek.eu} valj={valjStorlek} sitter={forslag?.passning === "sitter" ? forslag.storlek.eu : null} rad />
      <View style={stil.del}>
        <Domtext sko={sko} storlek={storlek} par={par} exempel={!pass} />
        {pass ? (
          <>
            <Knapp onPress={() => router.push({ pathname: "/sko/[handle]", params: { handle: sko.handle } })}>{t("rontgen.tillSkon", { namn: sko.namn })}</Knapp>
            <View>
              <Text>{t("fotpasset.vh", { v: pass.par.vanster.langd, h: pass.par.hoger.langd })}</Text>
              <Text sort="liten" farg="tyst">{t("fotpasset.sakert.linjal", { mm: matfel.linjal })}</Text>
              <Knapp sort="text" onPress={() => router.push("/fotpass")}>{t("fotpasset.matOm")}</Knapp>
            </View>
          </>
        ) : <Knapp onPress={() => router.push("/fotpass")}>{t("rontgen.mat")}</Knapp>}
        {saknas > 0 && <Text sort="liten" farg="tyst">{t("app.rontgen.saknas", { antal: saknas })}</Text>}
        <Text sort="liten" farg="tyst">{t("rontgen.ansvar")}</Text>
      </View>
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
  topp: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 16, paddingHorizontal: SIDA },
  vaxer: { flexShrink: 1 },
  skoval: { paddingHorizontal: SIDA, gap: 24 },
  sko: { minHeight: 48, justifyContent: "center", borderBottomWidth: 3 },
  bild: { alignItems: "center", paddingVertical: 12 },
  del: { paddingHorizontal: SIDA, paddingTop: 12, gap: 20 },
});
