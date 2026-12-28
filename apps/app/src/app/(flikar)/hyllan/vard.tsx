import { behover } from "@kardua/passform";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Klocka } from "@/komponenter/Klocka";
import { Kryss } from "@/komponenter/Kryss";
import { useLjus } from "@/komponenter/Ljus";
import { Sedan } from "@/komponenter/Sedan";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Val } from "@/komponenter/Val";
import { Vardklar } from "@/komponenter/Vardklar";
import { Verktygsrad } from "@/komponenter/Verktygsrad";
import { avbokaKlocka } from "@/lib/avisering";
import { bild, scener } from "@/lib/bilder";
import { idag } from "@/lib/datum";
import { kannVal } from "@/lib/kann";
import { useHyllsko } from "@/lib/kund";
import { t } from "@/lib/texter";
import { andraPagaende, arVardmaterial, harKlocka, syslor, sysslaFor, usePagaende, vardmaterial, type Syssla, type Vardmaterial } from "@/lib/vard";

type Vag = { id?: string; gor?: string; material?: string };

/** Skovård i tre steg, för en sko på hyllan eller för vilken sko som helst. */
export default function Vard() {
  const vag = useLocalSearchParams<Vag>();
  const router = useRouter();
  const sko = useHyllsko(vag.id) ?? null;
  const kant = [sko?.material, vag.material].find((m) => arVardmaterial(m));
  const [valt, sattMaterial] = useState<Vardmaterial>(kant ?? (vag.gor === "borste" ? "mocka" : vag.gor === "skolj" ? "gummi" : "lader"));
  /* Är skon på hyllan av läder, mocka, textil eller gummi vet vi det redan och frågar inte. */
  const material = sko && arVardmaterial(sko.material) ? sko.material : valt;
  const [val, sattVal] = useState<string | undefined>(vag.gor ?? (sko && behover(sko, idag())) ?? undefined);
  const syssla = sysslaFor(material, val);
  const ljus = useLjus();
  const { width } = useWindowDimensions();

  return (
    <Skarm>
      <Topprad>{sko && <Text sort="liten" farg="tyst">{sko.namn}</Text>}</Topprad>
      <View style={stil.del}>
        <Text sort="rubrik">{t(`skovard.guide.${syssla}.rubrik`)}</Text>
        {material === "gummi"
          ? <Bild source={bild("/bilder/pol.webp", width)} style={{ width, height: width * 0.72, marginHorizontal: -SIDA }} contentPosition="bottom" accessible={false} />
          : <Bild source={scener.skovard} style={{ width, height: width * 0.56, marginHorizontal: -SIDA }} accessible={false} />}
        {!(sko && arVardmaterial(sko.material)) && (
          <View style={stil.grupp}>
            <Text sort="stark">{t("skovard.material")}</Text>
            <Val etikett={t("skovard.material")} val={vardmaterial.map((m) => [m, t(`material.${m}`)] as const)} valda={[material]} valj={sattMaterial} />
          </View>
        )}
        {syslor[material].length > 1 && (
          <View style={stil.grupp}>
            <Text sort="stark">{t("skovard.vad")}</Text>
            <Val etikett={t("skovard.vad")} val={(syslor[material] as readonly Syssla[]).map((s) => [s, t(`skovard.syssla.${s}`)] as const)} valda={[syssla]} valj={sattVal} />
          </View>
        )}
        <Steg syssla={syssla} nyckel={`${sko?.id ?? material}:${syssla}`} sok={`${sko ? `id=${encodeURIComponent(sko.id)}` : `material=${material}`}&gor=${syssla}`} kant={ljus.kant}>
          <Vardklar sko={sko} material={material} syssla={syssla} byt={sattVal} />
        </Steg>
        <Verktygsrad namn="laga" gor={() => router.push(sko ? { pathname: "/hyllan/laga", params: { id: sko.id } } : "/hyllan/laga")} />
      </View>
      <Sedan fran="skovard" />
    </Skarm>
  );
}

/** Stegen bockas av ett i taget. Det som visas på slutet kommer först när alla tre är klara. */
function Steg({ syssla, nyckel, sok, kant, children }: { syssla: Syssla; nyckel: string; sok: string; kant: string; children: React.ReactNode }) {
  const { gjort } = usePagaende(nyckel);
  const satt = (n: number, klart: boolean) => {
    kannVal();
    andraPagaende(nyckel, (p) => ({ gjort: klart ? [...p.gjort, n] : p.gjort.filter((x) => x !== n), ...(klart && harKlocka(syssla, n) ? { slutar: null } : null) }));
    if (klart && harKlocka(syssla, n)) avbokaKlocka().catch(() => {});
  };
  return (
    <>
      <View>
        {([1, 2, 3] as const).map((n) => (
          <View key={n} style={[stil.steg, { borderTopColor: kant }]}>
            <Kryss ikryssad={gjort.includes(n)} satt={(v) => satt(n, v)}>{t(`skovard.guide.${syssla}.${n}`)}</Kryss>
            {harKlocka(syssla, n) && !gjort.includes(n) && <View style={stil.klocka}><Klocka nyckel={nyckel} sok={sok} /></View>}
          </View>
        ))}
      </View>
      {gjort.length === 3 ? children : <Text sort="liten" farg="tyst">{t(`skovard.guide.${syssla}.nar`)}</Text>}
    </>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 24 },
  grupp: { gap: 10 },
  steg: { borderTopWidth: 1, paddingVertical: 10 },
  klocka: { paddingLeft: 38, paddingBottom: 8 },
});
