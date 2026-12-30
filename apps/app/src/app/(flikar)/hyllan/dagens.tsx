import { antalGanger, oppetKop, type Vaderlage } from "@kardua/passform";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, useWindowDimensions, View } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Hyllbild } from "@/komponenter/Hyllbild";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { Reglage } from "@/komponenter/Reglage";
import { Sedan } from "@/komponenter/Sedan";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Tradning } from "@/komponenter/Snore";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Tryck } from "@/komponenter/Tryck";
import { Vaderstaplar } from "@/komponenter/Vaderstaplar";
import { Ensam } from "@/komponenter/Vagg";
import { Val } from "@/komponenter/Val";
import { avbokaAviseringar, avbokaRetur, beOmLov } from "@/lib/avisering";
import { scener } from "@/lib/bilder";
import { valjDagens, type Dagsvader } from "@/lib/dagens";
import { parrad, vaderrad, vardrad } from "@/lib/dagenstext";
import { visaKortDag } from "@/lib/form";
import { kannKlart } from "@/lib/kann";
import { angraTaPa, kundforrad, taPa, useAvisering, useHylla, useStad } from "@/lib/kund";
import { finnSko } from "@/lib/skor";
import { stader, stadlista } from "@/lib/stader";
import { sprak, t } from "@/lib/texter";
import { useDagensVader, valjStad, valjVader } from "@/lib/vader";
import { useHyllfoto } from "@/lib/hyllfoto";

const lagen: readonly Vaderlage[] = ["torrt", "varme", "regn", "slask", "minusgrader"];

export default function Dagens() {
  const vader = useDagensVader();
  const stad = useStad();
  const tom = !useHylla().length;
  const { width } = useWindowDimensions();
  const [byterStad, sattByter] = useState(false);

  /* Utan skor finns inget att välja bland. Då är det onödigt att först fråga om vädret. */
  if (tom) return <TomHylla />;
  if (vader.lage === "stad" || byterStad) return <Stadval klar={() => sattByter(false)} />;
  if (vader.lage === "hamtar") return <Skarm><Topprad /><View style={stil.del}><Text sort="rubrik">{t("dagens.rubrik")}</Text><Tradning text={t("gemensamt.laddar")} /></View></Skarm>;
  if (vader.lage === "valj") {
    return (
      <Skarm>
        <Topprad />
        <View style={stil.del}>
          <Text sort="rubrik">{t("app.dagens.vilket")}</Text>
          <Text>{vader.fel ? t("dagens.vaderFel") : t("app.dagens.vilketText")}</Text>
          <Val etikett={t("dagens.valjVader")} val={lagen.map((l) => [l, t(`vader.${l}`)] as const)} valda={[]} valj={valjVader} />
        </View>
        <Bild source={scener.regn} contentPosition="bottom" style={[stil.nederst, { width, minHeight: width * 0.9 }]} accessible={false} />
      </Skarm>
    );
  }
  return <Paret vader={vader.vader} dag={vader.dag} stad={stad && vader.vader.timmar ? stader[stad] : null} bytStad={() => sattByter(true)} />;
}

function Paret({ vader, dag, stad, bytStad }: { vader: Dagsvader; dag: string; stad: string | null; bytStad: () => void }) {
  const router = useRouter();
  const ljus = useLjus();
  const { width } = useWindowDimensions();
  const hylla = useHylla();
  const [hoppade, hoppa] = useState<string[]>([]);
  const val = valjDagens(hylla, vader.lage, dag, hoppade);
  const { sko } = val;
  const retur = sko && oppetKop(sko, dag);
  const ur = finnSko(sko?.handle);
  const { foto, fel } = useHyllfoto(sko, width);
  const rubrik = `${vaderrad(vader)} ${sko ? parrad(val) : ""}`.trim();
  const vat = vader.lage === "regn" || vader.lage === "slask";

  return (
    <Skarm botten="yta">
      <Topprad />
      <View style={[stil.del, { paddingBottom: 18 }]}>
        <Text farg="tyst">{[stad, visaKortDag(new Date())].filter(Boolean).join(", ")}</Text>
        <Text sort="rubrik" style={stil.stor}>{rubrik}</Text>
      </View>
      {sko && (sko.handle === "backe" && vat
        ? <Bild source={scener.regn} style={{ width, height: width * 0.84 }} accessible={false} />
        : foto && foto.sort !== "tavla"
          ? <Ensam foto={foto} bredd={width} alt={ur?.alt[sprak] ?? sko.namn} fel={fel} />
          : <Hyllbild sko={sko} bredd={width} hojd={width * 0.8} />)}
      <View style={[stil.panel, { backgroundColor: ljus.botten }]}>
        {vader.timmar && vader.grader && <Vaderstaplar timmar={vader.timmar} {...vader.grader} />}
        {!sko ? (
          /* Enda gången appen föreslår ett köp: när hyllan inte har något som klarar vädret. */
          <><Text>{t("dagens.ingetPar")}</Text><Knapp sort="ram" onPress={() => router.navigate({ pathname: "/", params: { klarar: vader.lage, visa: undefined, urval: undefined } })}>{t("dagens.seSkor", { vader: t(`vader.${vader.lage}`).toLowerCase() })}</Knapp></>
        ) : (
          <>
            <Text>{t(`dagens.varfor.${vader.lage}`)} {vardrad(val)}</Text>
            {val.vard && <Knapp sort="text" onPress={() => router.push({ pathname: "/hyllan/vard", params: { id: sko.id, gor: val.vard } })}>{t("hyllan.seHur")}</Knapp>}
            {val.tagen ? (
              <View style={stil.klart}>
                <Text sort="stark" style={stil.vaxer} accessibilityLiveRegion="polite">{t("dagens.tagna", { sko: sko.namn, antal: antalGanger(sko) })}</Text>
                <Knapp sort="text" onPress={() => angraTaPa(sko.id, dag)}>{t("hyllan.angraIdag")}</Knapp>
              </View>
            ) : (
              <>
              {retur && <Text sort="stark">{t("dagens.gallerRetur", { dag: visaKortDag(new Date(`${retur}T12:00:00`)) })}</Text>}
              <View style={stil.knappar}>
                <Knapp style={stil.fyll} onPress={() => { taPa(sko.id, dag); avbokaRetur(sko.id).catch(() => {}); hoppa([]); kannKlart(); }}>{t("dagens.tagPa")}</Knapp>
                {val.fler && <Knapp style={stil.fyll} sort="ram" onPress={() => hoppa((h) => (h.length + 1 >= hylla.length ? [] : [...h, sko.id]))}>{t("dagens.annat")}</Knapp>}
              </View>
              </>
            )}
          </>
        )}
        <Paminnelse />
        <Knapp sort="text" onPress={() => router.push("/hyllan/packa")}>{t("hyllan.packa")}</Knapp>
        {vader.timmar
          ? <View><Knapp sort="text" onPress={bytStad}>{t("dagens.bytStad")}</Knapp><Text sort="liten" farg="tyst">{t("dagens.kalla")}</Text></View>
          : <View><Text sort="liten" farg="tyst">{t("app.dagens.sjalv")}</Text><Knapp sort="text" onPress={() => valjVader(null)}>{t("app.dagens.bytVader")}</Knapp></View>}
      </View>
      <View style={{ backgroundColor: ljus.botten }}><Sedan fran="dagens" /></View>
    </Skarm>
  );
}

/** Aviseringen är av från början. Telefonen frågar om lov först när kunden slår på den. */
function Paminnelse() {
  const avisering = useAvisering();
  const ljus = useLjus();
  const [nekad, sattNekad] = useState(false);
  const satt = async (pa: boolean) => {
    const lov = pa ? await beOmLov().catch(() => "nej" as const) : "ja";
    sattNekad(pa && lov !== "ja");
    kundforrad.skriv((k) => ({ ...k, avisering: pa && lov === "ja" }));
    if (!pa) await avbokaAviseringar().catch(() => {});
  };
  return (
    <View style={[stil.pamin, { borderTopColor: ljus.kant, borderBottomColor: ljus.kant }]}>
      <Reglage pa={avisering} satt={(v) => void satt(v)} etikett={t("app.dagens.pamin")} hjalp={t("app.dagens.paminHjalp")} />
      <Text sort="liten" farg="tyst">{t("app.dagens.paminHjalp")}</Text>
      {nekad && <><Text sort="liten" farg="fel" accessibilityRole="alert">{t("app.dagens.nekad")}</Text><Knapp sort="text" onPress={() => void Linking.openSettings()}>{t("app.dagens.installningar")}</Knapp></>}
    </View>
  );
}

function TomHylla() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  return (
    <Skarm>
      <Topprad />
      <View style={[stil.del, { gap: 16 }]}>
        <Text sort="rubrik">{t("dagens.rubrik")}</Text>
        <Text>{t("dagens.tomHylla")}</Text>
        <Knapp onPress={() => router.push("/hyllan/lagg-till")}>{t("dagens.laggTill")}</Knapp>
      </View>
      <Bild source={scener.hyllvagg} contentPosition="top" style={[stil.nederst, { width, minHeight: width }]} accessible={false} />
    </Skarm>
  );
}

function Stadval({ klar }: { klar: () => void }) {
  const stad = useStad();
  const ljus = useLjus();
  return (
    <Skarm>
      <Topprad tillbaka={stad ? klar : undefined} />
      <View style={stil.del}>
        <Text sort="rubrik">{t("dagens.valjStad")}</Text>
        <Text>{t("dagens.ingress")}</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel={t("dagens.stad")}>
          {stadlista.map(([nyckel, namn]) => (
            <Tryck key={nyckel} ner={0.985} accessibilityRole="radio" accessibilityState={{ checked: stad === nyckel }} aria-checked={stad === nyckel} onPress={() => { valjStad(nyckel); valjVader(null); klar(); }} style={[stil.stad, { borderTopColor: ljus.kant }]}>
              <Text sort={stad === nyckel ? "stark" : "brod"}>{namn}</Text>
            </Tryck>
          ))}
        </View>
      </View>
    </Skarm>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 12 },
  /* Fotot fyller det som är kvar av skärmen, ända ner till flikarna. */
  nederst: { flexGrow: 1, marginTop: 28, marginBottom: -32 },
  stor: { fontSize: 40, lineHeight: 43 },
  panel: { flexGrow: 1, paddingHorizontal: SIDA, paddingTop: 22, paddingBottom: 32, marginBottom: -32, gap: 18 },
  knappar: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  fyll: { flexGrow: 1 },
  klart: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16 },
  vaxer: { flex: 1, minWidth: 160 },
  pamin: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 10, gap: 4 },
  stad: { minHeight: 52, justifyContent: "center", borderTopWidth: 1 },
});
