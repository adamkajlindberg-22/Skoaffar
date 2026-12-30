import { storlekFor } from "@kardua/passform";
import { fotIText, type Arende, type Sko } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Linking, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Falt } from "@/komponenter/Falt";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Skorad } from "@/komponenter/Skorad";
import { Text } from "@/komponenter/Text";
import { Tryck } from "@/komponenter/Tryck";
import { Verktygsrad } from "@/komponenter/Verktygsrad";
import { scener } from "@/lib/bilder";
import { bristtext } from "@/lib/brist";
import { forEgnaSkor, type Eget } from "@/lib/egnaskor";
import { sidlank, type Sida } from "@/lib/sajten";
import { saknar, varfor } from "@/lib/skal";
import { useSkor } from "@/lib/skor";
import { skrivTal, t } from "@/lib/texter";
import { snabbval, svara } from "@/lib/vidare";

/** Verktygens skärmar. */
const vagar = { packa: "/hyllan/packa", snorningen: "/hyllan/snorning", skovard: "/hyllan/vard", laga: "/hyllan/laga", provrundan: "/hyllan/prova" } as const satisfies Record<Eget, string>;
/** Vart de praktiska frågorna leder. Fotpasset och Provrundan finns i appen, resten är sidor på sajten. */
const praktiska = {
  order: ["konto", "kundservice"], leverans: ["frakt"], frakt: ["frakt"], land: ["frakt"], retur: ["frakt", "provrundan"], byte: ["provrundan", "frakt"], angra: ["angra"],
  betalning: ["villkor"], reklamation: ["reklamation", "kundservice"], present: ["fotpasset", "frakt"], storlek: ["fotpasset"], flytta: ["uppgifter"], uppgifter: ["uppgifter"], kontakt: ["kundservice"], damherr: ["fotpasset"], hej: [], tack: [],
} as const satisfies Record<Arende, readonly Vag[]>;
type Vag = Sida | "provrundan" | "fotpasset" | "uppgifter";
const forslag = [t("sokning.forslag1"), t("sokning.forslag2"), t("sokning.forslag3")];

export default function Fraga() {
  const skor = useSkor();
  const ljus = useLjus();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const rulle = useRef<ScrollViewInstance>(null);
  const [text, sattText] = useState("");
  const [samtal, sattSamtal] = useState<string[]>([]);
  const fraga = (s: string) => {
    if (!s.trim()) return;
    sattSamtal((f) => [...f, s.trim()]);
    sattText("");
    rulle.current?.scrollTo({ y: 0, animated: false });
  };

  if (samtal.length) return <Skarm ref={rulle} style={stil.del}><Svaret skor={skor} samtal={samtal} fraga={fraga} borjaOm={() => sattSamtal([])} /></Skarm>;
  return (
    <Skarm ref={rulle} style={stil.del}>
      <Text sort="rubrik">{t("app.fraga.rubrik")}</Text>
      <Bild source={scener.disk} style={{ width, height: width * 0.41, marginHorizontal: -SIDA }} accessible={false} />
      <Text>{t("app.fraga.ingress")}</Text>
      <Falt etikett={t("sokning.etikett")} doldEtikett multiline value={text} onChangeText={sattText} maxLength={300} submitBehavior="blurAndSubmit" returnKeyType="search" onSubmitEditing={() => fraga(text)} />
      <Knapp av={!text.trim()} onPress={() => fraga(text)}>{t("app.fraga.knapp")}</Knapp>
      <View style={{ gap: 4 }}>
        <Text sort="liten" farg="tyst">{t("sokning.tipsa")}</Text>
        {forslag.map((f) => (
          <Tryck key={f} ner={0.985} onPress={() => fraga(f)} style={[stil.forslag, { borderTopColor: ljus.kant }]}><Text>{f}</Text></Tryck>
        ))}
      </View>
      <Knapp sort="text" onPress={() => router.push("/valj")}>{t("fraga.guide")}</Knapp>
    </Skarm>
  );
}

/** Svaret på den senaste frågan, med det som sagts tidigare i minnet. */
function Svaret({ skor, samtal, fraga, borjaOm }: { skor: Sko[]; samtal: string[]; fraga: (s: string) => void; borjaOm: () => void }) {
  const ljus = useLjus();
  const router = useRouter();
  const [mer, sattMer] = useState("");
  const svar = svara(skor, samtal);
  const { vard, traffar, minns, arende, oklar } = svar;
  /* Dam och herr är redan besvarat ovanför. */
  const brist = arende && svar.brist?.typ === "damherr" ? null : svar.brist;
  const val = snabbval(skor, svar);
  /* Bara en praktisk fråga: då är svaret inte skor, och inte heller att vi saknar dem. */
  const ensam = !!arende && !traffar.length && !brist && !oklar;
  const senast = samtal.at(-1)!;
  const forut = samtal.slice(0, -1);
  const skicka = () => { fraga(mer); sattMer(""); };
  return (
    <>
      <View style={{ gap: 8 }}>
        {forut.length > 0 && <Text sort="liten" farg="tyst" accessibilityLabel={`${t("app.fraga.samtal")}: ${forut.join(". ")}`}>{forut.join("\n")}</Text>}
        <View accessible accessibilityLabel={`${t("app.fraga.din")}: ${senast}`} style={[stil.fraga, { backgroundColor: ljus.yta }]}><Text sort="stark">{senast}</Text></View>
      </View>
      {!vard && !ensam && <Egna text={senast} />}
      {arende && <Praktiskt arende={arende} text={senast} />}
      {ensam ? null : traffar.length ? (
        <View style={{ gap: 24 }}>
          <Text sort="mellan" accessibilityLiveRegion="polite">{brist && brist.typ !== "last" ? bristtext(brist, skor) : t("fraga.utanAi", { antal: traffar.length })}</Text>
          {brist?.typ === "last" && <Text>{bristtext(brist, skor)}</Text>}
          {svar.fraga.plagg && <Knapp sort="ram" style={stil.vanster} onPress={() => router.push({ pathname: "/matcha", params: { farg: svar.fraga.plagg! } })}>{t("fraga.matcha", { plagg: t(`matcha.plagg.${svar.fraga.plagg}`).toLowerCase() })}</Knapp>}
          {traffar.map(({ sko, skal }) => <Skorad key={sko.handle} sko={sko} varfor={varfor(sko, skal)} saknar={saknar(sko, svar.fraga)} />)}
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          <Text sort="rubrik" accessibilityLiveRegion="polite">{vard ? t("app.fraga.vard") : brist ? bristtext(brist, skor) : t("app.fraga.inget")}</Text>
          {brist?.typ === "sort"
            ? <Knapp sort="ram" style={stil.vanster} onPress={() => router.navigate({ pathname: "/", params: { visa: undefined, klarar: undefined, urval: undefined } })}>{t("sokning.allaSkor")}</Knapp>
            : <Text>{t(vard ? "app.fraga.vardText" : oklar ? "fraga.oklar" : "app.fraga.ingetTips")}{!vard && minns.length > 0 ? ` ${t("app.fraga.kvar")}` : ""}</Text>}
        </View>
      )}
      {vard && <Egna text={senast} />}
      <View style={{ gap: 12, paddingTop: 8 }}>
        <Text sort="stark" accessibilityRole="header">{t("fraga.vidare")}</Text>
        {val.length > 0 && <View style={stil.val}>{val.map((v) => <Knapp key={v} sort="ram" onPress={() => fraga(v)}>{v}</Knapp>)}</View>}
        <Falt etikett={t("fraga.merEtikett")} doldEtikett placeholder={t("app.fraga.merExempel")} value={mer} onChangeText={sattMer} maxLength={300} returnKeyType="search" enterKeyHint="search" onSubmitEditing={skicka} />
        <Knapp av={!mer.trim()} onPress={skicka}>{t("fraga.knapp")}</Knapp>
        <Knapp sort="text" onPress={borjaOm}>{t("fraga.borjaOm")}</Knapp>
      </View>
      {!vard && !ensam && <Text sort="liten" farg="tyst">{t("app.fraga.sa")} {traffar[0]?.sko.exempel ? t("gemensamt.exempel") : ""}</Text>}
    </>
  );
}

/** Ett kort svar på en praktisk fråga, och vägen dit den löses. Utan sajtens adress visas bara svaret. */
function Praktiskt({ arende, text }: { arende: Arende; text: string }) {
  const router = useRouter();
  /* Har kunden redan skrivit måttet ska svaret vara en storlek, inte en uppmaning att mäta. */
  const mm = arende === "storlek" ? fotIText(text) : null;
  const eu = (typ: "sneaker" | "kanga") => skrivTal(storlekFor(mm!, typ) ?? 0);
  const vag = (v: Vag) => {
    if (v === "fotpasset") return { lank: false, gor: () => router.push("/fotpass") };
    if (v === "uppgifter") return { lank: false, gor: () => router.push("/uppgifter") };
    if (v === "provrundan") return { lank: false, gor: () => router.push({ pathname: vagar.provrundan, params: { fran: "fraga" } }, { withAnchor: true }) };
    const url = sidlank(v);
    return url ? { lank: true, gor: () => void Linking.openURL(url) } : null;
  };
  return (
    <View style={{ gap: 12 }}>
      <Text sort="mellan" accessibilityLiveRegion="polite">{mm ? t("fraga.fotmatt", { mm, sneaker: eu("sneaker"), kanga: eu("kanga"), lika: eu("sneaker") === eu("kanga") ? "ja" : "nej" }) : t(`fraga.arende.${arende}`)}</Text>
      {praktiska[arende].map((v, i) => { const w = vag(v); return w && <Knapp key={v} sort={i ? "text" : "ram"} lank={w.lank} onPress={w.gor}>{t(`fraga.vag.${v}`)}</Knapp>; })}
    </View>
  );
}

/* Hyllan läggs under verktyget, annars skulle fliken Hyllan bara visa verktyget. Topprad går tillbaka hit. */
/** Vägen till verktyget för den som frågar om skor de redan har. Står före förslagen på nya skor, men efter hänvisningen till vården. */
function Egna({ text }: { text: string }) {
  const router = useRouter();
  const hittade = forEgnaSkor(text);
  if (!hittade.length) return null;
  return (
    <View style={{ gap: 10 }}>
      <Text sort="mellan">{t("app.fraga.egna")}</Text>
      <View>{hittade.map((n) => <Verktygsrad key={n} namn={n} gor={() => router.push({ pathname: vagar[n], params: { fran: "fraga" } }, { withAnchor: true })} />)}</View>
    </View>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 20 },
  forslag: { minHeight: 52, justifyContent: "center", borderTopWidth: 1, paddingVertical: 12 },
  fraga: { padding: 16 },
  vanster: { alignSelf: "flex-start" },
  val: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
