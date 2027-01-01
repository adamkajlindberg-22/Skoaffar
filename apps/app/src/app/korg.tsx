import type { Korg, Korgrad } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, StyleSheet, useWindowDimensions, View } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Skokort } from "@/komponenter/Skokort";
import { Storlekar } from "@/komponenter/Storlekar";
import { Tradning } from "@/komponenter/Snore";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Tryck } from "@/komponenter/Tryck";
import { bild } from "@/lib/bilder";
import { leveransdag, visaDag, visaPris } from "@/lib/form";
import { oppnaKassa } from "@/lib/kassa";
import { andraAntal, arBetald, hamtaKassan, hamtaKorg, kassanStangd, kopKlart, laggIKorgen, useKorg } from "@/lib/korg";
import { useFotpass, useGillade } from "@/lib/kund";
import { doma } from "@/lib/passa";
import { adress } from "@/lib/server";
import { finnSko, useSkor } from "@/lib/skor";
import { skrivTal, sprak, t } from "@/lib/texter";
import { Fotoruta } from "@/komponenter/Skobild";
import { sidlank } from "@/lib/sajten";

export default function Varukorg() {
  const router = useRouter();
  const { korg, jobbar, fel } = useKorg();
  const [borta, sattBorta] = useState<Korgrad | null>(null);
  useEffect(() => void hamtaKorg(), []);
  const tillSkorna = () => { router.dismissAll(); router.replace("/"); };
  const tom = !korg?.rader.length;
  return (
    <Skarm utanFlikar blad fot={korg && !tom ? <Kassa korg={korg} jobbar={jobbar} /> : undefined}>
      <Topprad stang />
      <View style={stil.del}>
        <Text sort="rubrik">{t("korg.rubrik")}</Text>
        {borta && !korg?.rader.some((r) => r.variantId === borta.variantId) && (
          <View style={stil.borta}>
            <Text accessibilityLiveRegion="polite">{t("korg.borta", { namn: rubrik(borta) })}</Text>
            <Knapp sort="text" av={jobbar} onPress={() => { void laggIKorgen(borta.variantId, borta.antal); sattBorta(null); }}>{t("korg.angra")}</Knapp>
          </View>
        )}
        {tom && jobbar && <Tradning text={t("korg.hamtar")} />}
        {tom && !jobbar && (
          <>
            <Text>{adress && !korg && fel === "hamta" ? t("app.korg.utanNat") : t("korg.tom")}</Text>
            {adress && !korg && fel === "hamta" && <Knapp onPress={() => void hamtaKorg()}>{t("gemensamt.forsokIgen")}</Knapp>}
            <Knapp sort={fel === "hamta" ? "text" : undefined} onPress={tillSkorna}>{t("korg.seSkor")}</Knapp>
          </>
        )}
        {fel && !tom && <Text farg="fel" accessibilityRole="alert">{t(`korg.fel.${fel}`)}</Text>}
        {korg?.rader.map((r) => <Rad key={r.id} rad={r} rader={korg.rader} exempel={korg.exempel} jobbar={jobbar} taBort={() => { sattBorta(r); void andraAntal(r.id, 0); }} />)}
        {korg?.exempel && !korg.kassa && !tom && <Text sort="liten" farg="tyst">{t("korg.exempel")}</Text>}
      </View>
      {tom && !jobbar && <Forslag />}
    </Skarm>
  );
}

/** Under en tom korg: det kunden har gillat, annars våra egna val. */
function Forslag() {
  const { width } = useWindowDimensions();
  const skor = useSkor();
  const gillade = useGillade();
  const mina = gillade.flatMap((h) => skor.find((s) => s.handle === h) ?? []);
  const visa = (mina.length ? mina : skor).slice(0, 4);
  return (
    <View style={stil.forslag}>
      <Text sort="mellan" style={{ paddingHorizontal: SIDA }}>{t(mina.length ? "korg.gillat" : "korg.valt")}</Text>
      <View style={stil.par}>{visa.map((s, i) => <Skokort key={s.handle} sko={s} bredd={(width - 2) / 2} plats={i % 2 ? "hoger" : "vanster"} />)}</View>
    </View>
  );
}

/** Hur storleken i korgen sitter. Sägs bara när både foten och skon är uppmätta. */
function useSitter(rad: Korgrad): string | null {
  const pass = useFotpass();
  const sko = finnSko(rad.handle);
  const storlek = sko?.storlekar.find((s) => s.eu === rad.eu);
  if (!pass || !sko || !storlek?.matt) return null;
  return t(`passning.${doma(sko, storlek, pass.par).passning}`, { storlek: skrivTal(storlek.eu) });
}

const rubrik = (r: Korgrad) => (r.eu === null ? r.namn : `${r.namn}, ${skrivTal(r.eu)}`);

function Rad({ rad, rader, exempel, jobbar, taBort }: { rad: Korgrad; rader: readonly Korgrad[]; exempel: boolean; jobbar: boolean; taBort: () => void }) {
  const ljus = useLjus();
  const router = useRouter();
  const sitter = useSitter(rad);
  const [byter, sattByter] = useState(false);
  const sko = finnSko(rad.handle);
  /* Storlekar som är slut eller redan ligger i korgen går inte att byta till. */
  const valbara = sko?.storlekar.filter((s) => s.eu === rad.eu || (s.iLager && !rader.some((r) => r.variantId === s.variantId))) ?? [];
  const byt = (eu: number) => { sattByter(false); const ny = valbara.find((s) => s.eu === eu); if (ny && eu !== rad.eu) void andraAntal(rad.id, rad.antal, ny.variantId); };
  const tillSkon = () => { router.dismissAll(); router.push({ pathname: "/sko/[handle]", params: { handle: rad.handle, fran: "korg", ...(rad.eu !== null && { storlek: String(rad.eu) }) } }); };
  return (
    <View style={[stil.vara, { borderTopColor: ljus.kant }]}>
      <View style={stil.rad}>
        {sko ? <Tryck accessibilityRole="link" accessibilityLabel={rubrik(rad)} onPress={tillSkon}><Fotoruta vag={rad.bild} vitt={rad.vitt} bredd={104} /></Tryck> : <Fotoruta vag={rad.bild} vitt={rad.vitt} bredd={104} />}
        <View style={stil.text}>
          <View style={stil.namn}>
            <Text sort="stark">{rad.namn}</Text>
            <Text sort="stark">{visaPris({ ...rad.pris, belopp: rad.pris.belopp * rad.antal })}</Text>
          </View>
          <Text sort="liten" farg="tyst">{rad.eu !== null ? t("app.korg.storlek", { storlek: skrivTal(rad.eu) }) : rad.detalj[sprak]}</Text>
          {sitter && <Text sort="knapp">{sitter}</Text>}
          {rad.slut && <Text sort="liten" farg="fel">{t("korg.slut")}</Text>}
          {!exempel && !rad.slut && rad.leveransdagar && <Text sort="liten" farg="tyst">{t("korg.hosDig", { dag: visaDag(leveransdag(rad.leveransdagar[1])) })}</Text>}
          <View style={stil.andra}>
            <View style={stil.antal}>
              <Stegknapp tecken="−" etikett={t("korg.farre", { namn: rad.namn })} av={jobbar || rad.antal <= 1} onPress={() => void andraAntal(rad.id, rad.antal - 1)} />
              <Text sort="stark" style={stil.siffra} accessibilityLiveRegion="polite">{rad.antal}</Text>
              <Stegknapp tecken="+" etikett={t("korg.fler", { namn: rad.namn })} av={jobbar || rad.antal >= 10} onPress={() => void andraAntal(rad.id, rad.antal + 1)} />
            </View>
            <Knapp sort="text" etikett={t("korg.taBort", { namn: rad.namn })} av={jobbar} onPress={taBort}>{t("gemensamt.taBort")}</Knapp>
            {valbara.length > 1 && !byter && <Knapp sort="text" etikett={`${t("app.korg.bytStorlek")}, ${rad.namn}`} av={jobbar} onPress={() => sattByter(true)}>{t("app.korg.bytStorlek")}</Knapp>}
          </View>
        </View>
      </View>
      {byter && sko && <View style={stil.storlekar}><Storlekar sko={{ ...sko, storlekar: valbara }} eu={rad.eu} valj={byt} rad /></View>}
    </View>
  );
}

function Stegknapp({ tecken, etikett, av, onPress }: { tecken: string; etikett: string; av: boolean; onPress: () => void }) {
  const ljus = useLjus();
  return (
    <Tryck accessibilityLabel={etikett} accessibilityState={{ disabled: av }} disabled={av} onPress={onPress} style={[stil.steg, { borderColor: av ? ljus.kant : ljus.falt }]}>
      <Text sort="mellan" accessibilityRole="none" farg={av ? "tyst" : "text"} maxFontSizeMultiplier={1.3}>{tecken}</Text>
    </Tryck>
  );
}

/** Exempelskor har ingen kassa, och det står på knappen. Bara servern kan släppa fram ett provköp. */
function Kassa({ korg, jobbar }: { korg: Korg; jobbar: boolean }) {
  const router = useRouter();
  /* Exempelkorgen får aldrig en kassa. I en riktig butik frågar vi servern först när kunden trycker. */
  const oppen = !korg.exempel || !!korg.kassa;
  const villkor = sidlank("villkor"), angra = sidlank("angra");
  const [oppnar, sattOppnar] = useState(false);
  const ga = async () => {
    sattOppnar(true);
    const kassa = await hamtaKassan();
    sattOppnar(false);
    if (kassa) await oppnaKassa(kassa, { kopt: () => kopKlart(korg), klart: () => { router.dismissAll(); router.replace("/hyllan"); }, stangd: kassanStangd, betald: arBetald }).catch(kassanStangd);
  };
  return (
    <View style={{ gap: 10 }}>
      <View style={stil.namn}>
        <Text sort="stark">{t("korg.summa")}</Text>
        <Text sort="stark">{visaPris(korg.summa)}</Text>
      </View>
      {!korg.exempel && <Text sort="liten" farg="tyst">{t("korg.moms")} {t("korg.oppetKop")}</Text>}
      <Knapp av={!oppen || jobbar} onPress={() => void ga()}>{t(oppnar ? "korg.oppnar" : oppen ? "korg.tillKassan" : "app.korg.exempelknapp")}</Knapp>
      {oppen && villkor && angra && (
        <View style={stil.lagen}>
          <Knapp sort="text" lank onPress={() => void Linking.openURL(villkor)}>{t("sidfot.villkor")}</Knapp>
          <Knapp sort="text" lank onPress={() => void Linking.openURL(angra)}>{t("korg.angerratt")}</Knapp>
        </View>
      )}
    </View>
  );
}

const stil = StyleSheet.create({
  lagen: { flexDirection: "row", flexWrap: "wrap", columnGap: 20 },
  del: { paddingHorizontal: SIDA, gap: 20, paddingTop: 8 },
  forslag: { gap: 18, paddingTop: 40 },
  par: { flexDirection: "row", flexWrap: "wrap", gap: 2 },
  vara: { paddingTop: 20, borderTopWidth: 1 },
  rad: { flexDirection: "row", gap: 16 },
  storlekar: { marginHorizontal: -SIDA, paddingTop: 10 },
  bild: { width: 104, height: 104 },
  text: { flex: 1, minWidth: 0, gap: 2 },
  namn: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 12 },
  andra: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 18, marginTop: 6 },
  antal: { flexDirection: "row", alignItems: "center", gap: 6 },
  borta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14 },
  steg: { width: 48, height: 48, borderWidth: 1.5, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  siffra: { minWidth: 28, textAlign: "center" },
});
