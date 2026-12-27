import type { Korg, Korgrad } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Skokort } from "@/komponenter/Skokort";
import { Tradning } from "@/komponenter/Snore";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Tryck } from "@/komponenter/Tryck";
import { bild } from "@/lib/bilder";
import { leveransdag, visaDag, visaPris } from "@/lib/form";
import { oppnaKassa } from "@/lib/kassa";
import { andraAntal, hamtaKorg, kopKlart, useKorg } from "@/lib/korg";
import { useFotpass, useGillade } from "@/lib/kund";
import { doma } from "@/lib/passa";
import { adress } from "@/lib/server";
import { finnSko, useSkor } from "@/lib/skor";
import { skrivTal, sprak, t } from "@/lib/texter";

export default function Varukorg() {
  const router = useRouter();
  const { korg, jobbar, fel } = useKorg();
  useEffect(() => void hamtaKorg(), []);
  const tillSkorna = () => { router.dismissAll(); router.replace("/"); };
  const tom = !korg?.rader.length;
  return (
    <Skarm utanFlikar fot={korg && !tom ? <Kassa korg={korg} jobbar={jobbar} /> : undefined}>
      <Topprad stang />
      <View style={stil.del}>
        <Text sort="rubrik">{t("korg.rubrik")}</Text>
        {tom && jobbar && <Tradning text={t("korg.hamtar")} />}
        {tom && !jobbar && (
          <>
            <Text>{adress && !korg && fel ? t("app.korg.utanNat") : t("korg.tom")}</Text>
            <Knapp onPress={tillSkorna}>{t("korg.seSkor")}</Knapp>
          </>
        )}
        {fel && !tom && <Text farg="fel" accessibilityRole="alert">{t("korg.fel")}</Text>}
        {korg?.rader.map((r) => <Rad key={r.id} rad={r} exempel={korg.exempel} jobbar={jobbar} />)}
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

function Rad({ rad, exempel, jobbar }: { rad: Korgrad; exempel: boolean; jobbar: boolean }) {
  const ljus = useLjus();
  const sitter = useSitter(rad);
  return (
    <View style={[stil.rad, { borderTopColor: ljus.kant }]}>
      <Bild source={rad.bild ? bild(rad.bild, 104) : null} style={stil.bild} accessible={false} />
      <View style={stil.text}>
        <View style={stil.namn}>
          <Text sort="stark">{rad.namn}</Text>
          <Text sort="stark">{visaPris({ ...rad.pris, belopp: rad.pris.belopp * rad.antal })}</Text>
        </View>
        <Text sort="liten" farg="tyst">{rad.eu !== null ? t("app.korg.storlek", { storlek: skrivTal(rad.eu) }) : rad.detalj[sprak]}</Text>
        {sitter && <Text sort="knapp">{sitter}</Text>}
        {!exempel && rad.leveransdagar && <Text sort="liten" farg="tyst">{t("korg.hosDig", { dag: visaDag(leveransdag(rad.leveransdagar[1])) })}</Text>}
        <View style={stil.andra}>
          <View style={stil.antal}>
            <Stegknapp tecken="−" etikett={t("korg.farre", { namn: rad.namn })} av={jobbar || rad.antal <= 1} onPress={() => void andraAntal(rad.id, rad.antal - 1)} />
            <Text sort="stark" style={stil.siffra} accessibilityLiveRegion="polite">{rad.antal}</Text>
            <Stegknapp tecken="+" etikett={t("korg.fler", { namn: rad.namn })} av={jobbar || rad.antal >= 10} onPress={() => void andraAntal(rad.id, rad.antal + 1)} />
          </View>
          <Knapp sort="text" etikett={t("korg.taBort", { namn: rad.namn })} av={jobbar} onPress={() => void andraAntal(rad.id, 0)}>{t("gemensamt.taBort")}</Knapp>
        </View>
      </View>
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
  const kassa = korg.kassa;
  return (
    <View style={{ gap: 10 }}>
      <View style={stil.namn}>
        <Text sort="stark">{t("korg.summa")}</Text>
        <Text sort="stark">{visaPris(korg.summa)}</Text>
      </View>
      {!korg.exempel && <Text sort="liten" farg="tyst">{t("korg.moms")} {t("korg.oppetKop")}</Text>}
      <Knapp av={!kassa || jobbar} onPress={() => kassa && void oppnaKassa(kassa, () => { kopKlart(korg); router.dismissAll(); router.replace("/hyllan"); })}>{t(kassa ? "korg.tillKassan" : "app.korg.exempelknapp")}</Knapp>
    </View>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 20, paddingTop: 8 },
  forslag: { gap: 18, paddingTop: 40 },
  par: { flexDirection: "row", flexWrap: "wrap", gap: 2 },
  rad: { flexDirection: "row", gap: 16, paddingTop: 20, borderTopWidth: 1 },
  bild: { width: 104, height: 104 },
  text: { flex: 1, minWidth: 0, gap: 2 },
  namn: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 12 },
  andra: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 18, marginTop: 6 },
  antal: { flexDirection: "row", alignItems: "center", gap: 6 },
  steg: { width: 48, height: 48, borderWidth: 1.5, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  siffra: { minWidth: 28, textAlign: "center" },
});
