import { behover, packa, type Vaderlage } from "@kardua/passform";
import type { Underlag } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Bank } from "@/komponenter/Bank";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { Sedan } from "@/komponenter/Sedan";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Val } from "@/komponenter/Val";
import { idag } from "@/lib/datum";
import { kannVal } from "@/lib/kann";
import { useHylla } from "@/lib/kund";
import { exempelhylla, klarar, langder, tillResa, underlagsval, vaderval, type Krav, type Resesko } from "@/lib/resa";
import { useSkor } from "@/lib/skor";
import { rada, t } from "@/lib/texter";

const ord = (k: Krav) => t(`packa.ord.${k}`);
const vaxla = <T,>(alla: readonly T[], x: T) => (alla.includes(x) ? alla.filter((y) => y !== x) : [...alla, x]);

/** Packa. Resan bestämmer, och skorna ställs fram på bänken bredvid väskan. */
export default function Packa() {
  const router = useRouter();
  const hylla = useHylla();
  const butiken = useSkor();
  const [dagar, sattDagar] = useState<(typeof langder)[number]>(2);
  const [vader, sattVader] = useState<readonly Vaderlage[]>(["torrt", "minusgrader"]);
  const [underlag, sattUnderlag] = useState<readonly Underlag[]>(["gata"]);
  const egna = hylla.length > 0;
  const mina = (egna ? hylla : exempelhylla()).map((s) => tillResa(s, butiken));
  const krav: Krav[] = [...vader, ...underlag];
  const val = packa(mina, { dagar, vader, underlag });
  /* Exempelskorna heter bara vad de är, så mitt i en mening skrivs de med liten bokstav. */
  const namn = rada(val.par.map((p) => (egna ? p.namn : p.namn.toLowerCase())));
  const saknas = krav.length ? ([...val.saknas.vader, ...val.saknas.underlag] as Krav[]) : [];
  /* Saknas något räcker paren inte, och då får det inte stå att de gör det. */
  const resten = saknas.length ? t("packa.inteNog", { vad: rada(saknas.map(ord)) }) : t("packa.racker", { antal: val.par.length });
  const svar = !krav.length ? t("packa.valj") : val.par.length ? `${t("packa.ta", { namn })} ${resten}` : t("packa.inget");

  return (
    <Skarm stannar={2}>
      <Topprad />
      <View style={stil.topp}><Text sort="rubrik">{t("packa.rubrik")}</Text></View>
      <Bank skor={val.par} alt={val.par.length ? t("packa.bank", { namn }) : t("packa.tomBank")} />
      <View style={stil.del}>
        <View style={{ gap: 6 }}>
          <Text sort="mellan" accessibilityLiveRegion="polite">{svar}</Text>
          {!egna && <Text sort="liten" farg="tyst">{t("packa.exempel")}</Text>}
        </View>
        <View style={stil.grupp}>
          <Text sort="stark">{t("packa.vader")}</Text>
          <Val flera etikett={t("packa.vader")} val={vaderval.map((v) => [v, t(`vader.${v}`)] as const)} valda={vader} valj={(v) => { kannVal(); sattVader(vaxla(vader, v)); }} />
        </View>
        <View style={stil.grupp}>
          <Text sort="stark">{t("packa.underlag")}</Text>
          <Val flera etikett={t("packa.underlag")} val={underlagsval.map((u) => [u, t(`underlag.${u}`)] as const)} valda={underlag} valj={(u) => { kannVal(); sattUnderlag(vaxla(underlag, u)); }} />
        </View>
        <View style={stil.grupp}>
          <Text sort="stark">{t("packa.dagar")}</Text>
          <Val etikett={t("packa.dagar")} val={langder.map((d) => [`${d}`, t(`packa.dag.${d}`)] as const)} valda={[`${dagar}`]} valj={(d) => { kannVal(); sattDagar(Number(d) as typeof dagar); }} />
        </View>
        {(val.par.length > 0 || saknas.length > 0) && krav.length > 0 && (
          <View>
            {val.par.map((p) => <Med key={p.id} sko={p} text={p.id === val.byte ? t("packa.byte") : t("packa.klarar", { vad: rada(klarar(p, krav).map(ord)) })} egen={egna} />)}
            {saknas.map((k) => <Saknad key={k} krav={k} gor={() => router.navigate({ pathname: "/", params: { klarar: k, visa: undefined, urval: undefined } })} />)}
          </View>
        )}
        {!egna && <Knapp onPress={() => router.push("/hyllan/lagg-till")}>{t("packa.laggTill")}</Knapp>}
        <View style={{ gap: 12 }}>
          <Text sort="mellan">{t("packa.rad")}</Text>
          {([1, 2, 3] as const).map((n) => <Text key={n}>{t(`packa.tips.${n}`)}</Text>)}
        </View>
      </View>
      <Sedan fran="packa" utanFoto />
    </Skarm>
  );
}

/** Ett par som följer med, varför, och om det behöver vård före resan. */
function Med({ sko, text, egen }: { sko: Resesko; text: string; egen: boolean }) {
  const router = useRouter();
  const ljus = useLjus();
  const vard = egen ? behover(sko, idag()) : null;
  return (
    <View style={[stil.rad, { borderTopColor: ljus.kant }]}>
      <Text sort="stark">{sko.namn}</Text>
      <Text>{text}</Text>
      {vard && <Text>{t(`packa.vard.${vard}`)}</Text>}
      {vard && <Knapp sort="text" etikett={`${sko.namn}. ${t("packa.saGor")}`} onPress={() => router.push({ pathname: "/hyllan/vard", params: { id: sko.id, gor: vard } })}>{t("packa.saGor")}</Knapp>}
    </View>
  );
}

/** Det som inget par på hyllan klarar. Då, och bara då, föreslås skor ur butiken. */
function Saknad({ krav, gor }: { krav: Krav; gor: () => void }) {
  const ljus = useLjus();
  return (
    <View style={[stil.rad, { borderTopColor: ljus.kant }]}>
      <Text>{t("packa.saknas", { vad: ord(krav) })}</Text>
      <Knapp sort="text" lank onPress={gor}>{t("packa.seSkor", { vad: ord(krav) })}</Knapp>
    </View>
  );
}

const stil = StyleSheet.create({
  topp: { paddingHorizontal: SIDA, paddingBottom: 18 },
  del: { paddingHorizontal: SIDA, paddingTop: 20, gap: 24 },
  grupp: { gap: 10 },
  rad: { paddingVertical: 12, borderTopWidth: 1, gap: 2 },
});
