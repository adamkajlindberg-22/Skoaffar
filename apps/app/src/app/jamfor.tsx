import { ovanform } from "@kardua/design";
import { jamforSkor, langstaFoten } from "@kardua/passform";
import { blanda, type Sko } from "@kardua/shopify";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Knapp } from "@/komponenter/Knapp";
import { Ljus, useLjus } from "@/komponenter/Ljus";
import { Sedan } from "@/komponenter/Sedan";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Skovaljare } from "@/komponenter/Skovaljare";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Tryck } from "@/komponenter/Tryck";
import { Uppifran } from "@/komponenter/Uppifran";
import { bild } from "@/lib/bilder";
import { visaPris } from "@/lib/form";
import { useFotpass } from "@/lib/kund";
import { doma, exempelfot, granserna, mattFor, narmast } from "@/lib/passa";
import { useSkor } from "@/lib/skor";
import { rada, skrivTal, sprak, t, tfri } from "@/lib/texter";
import { medSkor } from "@/komponenter/Butiken";
import { Fotoruta, Skobild } from "@/komponenter/Skobild";

/** Två skor i samma skala, med samma fot i, och skillnaderna i millimeter. */
export default medSkor(Jamfor);
function Jamfor() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const ljus = useLjus();
  const { a, b } = useLocalSearchParams<{ a?: string; b?: string }>();
  const skor = blanda(useSkor());
  const pass = useFotpass();
  const par = pass?.par ?? exempelfot;
  const finns = (h?: string) => skor.find((s) => s.handle === h)?.handle;
  const forst = finns(a) ?? skor[0]?.handle ?? "";
  const [valda, sattValda] = useState<[string, string]>([forst, finns(b) ?? skor.find((s) => s.handle !== forst)?.handle ?? ""]);
  /* Den andra skon är den man vill byta, om man kom från en sko. */
  const [byter, sattByter] = useState<0 | 1>(1);
  const [A, B] = valda.map((h) => skor.find((s) => s.handle === h)) as [Sko | undefined, Sko | undefined];
  if (!A || !B) return <Skarm utanFlikar><Topprad /><View style={stil.del}><Text>{t("app.sidan.finnsInte")}</Text></View></Skarm>;

  const skorna = [A, B].map((sko) => { const storlek = narmast(sko, par); return { sko, storlek, dom: doma(sko, storlek, par) }; }) as [Rad, Rad];
  const [x, y] = skorna;
  const skillnad = jamforSkor(mattFor(x.storlek), mattFor(y.storlek));
  const fot = langstaFoten(par).fot.langd;
  const saknas = t("jamfor.saknas");
  const mm = (n: number | null, ord: "langre" | "bredare" | "hogre") => (n === null ? t("jamfor.vetInte") : n === 0 ? t("jamfor.lika") : t(`jamfor.${ord}`, { namn: n > 0 ? A.namn : B.namn, mm: Math.abs(n) }));
  const inre = (v: number | undefined, raknat: boolean) => (v === undefined ? saknas : `${t("gemensamt.mm", { tal: Math.round(v) })}${raknat ? ` (${t("jamfor.raknat")})` : ""}`);
  const bada = (f: (r: Rad) => string): [string, string] => [f(x), f(y)];
  const rader: [string, [string, string], string?][] = [
    [t("passning.storlek"), bada((r) => skrivTal(r.storlek.eu))],
    [t("jamfor.dom"), bada((r) => (r.storlek.matt ? t(`passning.${r.dom.passning}`, { storlek: skrivTal(r.storlek.eu) }) : t("passning.saknas")))],
    [t("jamfor.langd"), bada((r) => inre(mattFor(r.storlek).inreLangd, !r.storlek.matt)), mm(skillnad.langd, "langre")],
    [t("jamfor.bredd"), bada((r) => inre(r.storlek.matt?.inreBredd, false)), mm(skillnad.bredd, "bredare")],
    [t("jamfor.klack"), bada((r) => (r.sko.klackMm === null ? saknas : t("gemensamt.mm", { tal: r.sko.klackMm }))), mm(A.klackMm === null || B.klackMm === null ? null : A.klackMm - B.klackMm, "hogre")],
    [t("jamfor.ovandel"), bada((r) => tfri(`material.${r.sko.material.ovandel ?? "saknas"}`))],
    [t("jamfor.sula"), bada((r) => tfri(`material.${r.sko.material.yttersula ?? "saknas"}`))],
    [t("jamfor.vader"), bada((r) => rada(r.sko.vader.map((v) => t(`vader.${v}`))) || saknas)],
    [t("jamfor.pris"), bada((r) => visaPris(r.storlek.pris ?? r.sko.pris))],
  ];
  /* Saknas måttet säger vi det, i stället för att gissa hur skon sitter. */
  const sitter = skorna.filter((r) => r.storlek.matt && r.dom.passning === "sitter");
  const utan = skorna.filter((r) => !r.storlek.matt);
  const vem = t("passning.dig");
  const rubrik = !pass ? t("jamfor.domRubrik.exempel") : sitter.length === 2 ? t("jamfor.domRubrik.bada", { vem }) : sitter[0] ? t(utan.length ? "jamfor.domRubrik.en" : "jamfor.domRubrik.a", { a: sitter[0].sko.namn, vem })
    : utan.length === 2 ? t("jamfor.domRubrik.vetInte") : utan.length ? t("jamfor.domRubrik.inte", { a: skorna.find((r) => r.storlek.matt)!.sko.namn, vem }) : t("jamfor.domRubrik.ingen", { vem });
  const luft = (r: Rad) => t(!r.storlek.matt ? "jamfor.utanMatt" : r.dom.luft < 0 ? "jamfor.kort" : "jamfor.luft", { namn: r.sko.namn, mm: Math.abs(r.dom.luft), min: granserna(r.sko)[0], max: granserna(r.sko)[1] });
  const valj = (h: string) => sattValda(([p, q]) => (byter === 0 ? [h, h === q ? p : q] : [h === p ? q : p, h]));

  return (
    <Skarm utanFlikar>
      <Topprad />
      <View style={stil.del}><Text sort="rubrik">{t("jamfor.rubrik")}</Text></View>
      <View style={stil.par} accessibilityRole="radiogroup" accessibilityLabel={t("app.jamfor.byt")}>
        {skorna.map((r, i) => (
          <Tryck key={i} ner={0.985} accessibilityRole="radio" accessibilityState={{ checked: byter === i }} aria-checked={byter === i} accessibilityLabel={`${t(i ? "jamfor.andra" : "jamfor.forsta")}, ${r.sko.namn}`} onPress={() => sattByter(i as 0 | 1)} style={[stil.sko, { borderBottomColor: byter === i ? ljus.text : ljus.kant }]}>
            {r.sko.bilder.dag === r.sko.bilder.kort ? <Skobild sko={r.sko} bredd={width / 2 - 2} /> : <Fotoruta vag={r.sko.bilder.dag} bredd={width / 2 - 2} />}
            <Text sort={byter === i ? "stark" : undefined} style={stil.namn}>{r.sko.namn}</Text>
          </Tryck>
        ))}
      </View>
      <Skovaljare skor={skor} vald={valda[byter]} valj={valj} />
      <View style={stil.del} accessibilityLiveRegion="polite">
        <Text sort="mellan" accessibilityRole="header">{rubrik}</Text>
        <Text>{luft(x)} {luft(y)}{pass ? "" : ` ${t("passning.exempelfot")}`}</Text>
        {!pass && <Knapp onPress={() => router.push({ pathname: "/fotpass", params: { fran: "skon" } })}>{t("jamfor.mat")}</Knapp>}
      </View>
      <Ljus namn="rontgen"><Ritning skorna={skorna} fot={fot} bredd={width} /></Ljus>
      <View style={[stil.del, { gap: 0 }]}>
        {rader.map(([namn, varden, skillnaden]) => (
          <View key={namn} accessible accessibilityLabel={`${namn}. ${A.namn}: ${varden[0]}. ${B.namn}: ${varden[1]}. ${skillnaden ?? ""}`} style={[stil.rad, { borderTopColor: ljus.kant }]}>
            <Text sort="liten" farg="tyst">{namn}{skillnaden ? `. ${skillnaden}.` : ""}</Text>
            <View style={stil.varden}>{varden.map((v, i) => <Text key={i} style={stil.varde}>{v}</Text>)}</View>
          </View>
        ))}
      </View>
      <View style={stil.del}>
        {skorna.map((r) => <Knapp key={r.sko.handle} sort="ram" etikett={`${t("jamfor.tillSkon", { namn: r.sko.namn })}, ${r.sko.rubrik[sprak]}`} onPress={() => router.push({ pathname: "/sko/[handle]", params: { handle: r.sko.handle, storlek: String(r.storlek.eu) } })}>{t("jamfor.tillSkon", { namn: r.sko.namn })}</Knapp>)}
      </View>
      <Sedan fran="jamfor" />
    </Skarm>
  );
}

interface Rad { sko: Sko; storlek: Sko["storlekar"][number]; dom: ReturnType<typeof doma> }

/** Båda skorna uppifrån med hälarna på samma linje, så att skillnaden i längd syns direkt. */
function Ritning({ skorna, fot, bredd }: { skorna: readonly Rad[]; fot: number; bredd: number }) {
  return (
    <View style={[stil.ritning, { backgroundColor: useLjus().botten }]}>
      {skorna.map((r) => (
        <View key={r.sko.handle}>
          <Text style={{ paddingHorizontal: SIDA }}>{r.sko.namn} {skrivTal(r.storlek.eu)}</Text>
          <Uppifran fot={fot} sko={mattFor(r.storlek).inreLangd} storlek={r.storlek.eu} langd={bredd} form={ovanform(r.sko.typ, r.sko.material.ovandel)} />
        </View>
      ))}
    </View>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 12, paddingVertical: 12 },
  par: { flexDirection: "row", gap: 4 },
  sko: { flex: 1, borderBottomWidth: 3 },
  namn: { paddingHorizontal: SIDA, paddingVertical: 10 },
  ritning: { paddingVertical: 20, gap: 8, marginVertical: 12 },
  rad: { borderTopWidth: 1, paddingVertical: 12, gap: 4 },
  varden: { flexDirection: "row", gap: 16 },
  varde: { flex: 1 },
});
