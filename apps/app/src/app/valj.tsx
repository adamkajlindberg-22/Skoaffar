import { ovanform } from "@kardua/design";
import { langstaFoten } from "@kardua/passform";
import { plaggen, plaggton, pristak, tillfallen, valjTre, type Kategori, type Plagg, type Tillfalle } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { useRef, useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bild } from "@/komponenter/Bild";
import { Byxor } from "@/komponenter/Byxor";
import { Knapp } from "@/komponenter/Knapp";
import { Ljus, useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Skokort } from "@/komponenter/Skokort";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Tryck } from "@/komponenter/Tryck";
import { Tyg } from "@/komponenter/Tyg";
import { Uppifran } from "@/komponenter/Uppifran";
import { Val } from "@/komponenter/Val";
import { bild, scener } from "@/lib/bilder";
import { visaPris } from "@/lib/form";
import { langdrad } from "@/lib/fotmatt";
import { kannVal } from "@/lib/kann";
import { useFotpass } from "@/lib/kund";
import { battre, iFotot } from "@/lib/matcha";
import { basta, doma, mattFor } from "@/lib/passa";
import { useSkor } from "@/lib/skor";
import { skrivTal, sprak, t } from "@/lib/texter";
import { punkten } from "@/lib/verktygsbild";
import { brukar, fragorna, nastaFraga, sitsen, skalen, type Falt, type Svar } from "@/lib/valj";
import { medSkor } from "@/komponenter/Butiken";
import { Skobild } from "@/komponenter/Skobild";

const platser: Record<Tillfalle, [source: Parameters<typeof Bild>[0]["source"], punkt: [number, number]]> = {
  regn: [scener.regn, [50, 70]], kontor: [scener.kontor, [62, 84]], fest: [scener.dans, [60, 82]], lopning: [scener.kullersten, [50, 60]],
  skog: [bild("/bilder/backe.webp"), [50, 60]], sommar: [bild("/bilder/omvag.webp"), [50, 70]], hemma: [bild("/bilder/torg.webp"), [50, 70]],
};

/** Hjälp mig välja. Fyra frågor i varsin miljö, och sedan ett par med skälen. Samma frågor och samma svar som på sajten. */
export default medSkor(Valj);
function Valj() {
  const router = useRouter();
  const { width, height, fontScale } = useWindowDimensions();
  const kant = useSafeAreaInsets();
  const skor = useSkor();
  const pass = useFotpass();
  const rulle = useRef<ScrollViewInstance>(null);
  const [svar, sattSvar] = useState<Svar>({});
  const [sort, sattSort] = useState<Kategori | null>(null);
  /* Svaren i den ordning de gavs, så att Tillbaka tar bort det senaste. */
  const [gangna, sattGangna] = useState<Falt[]>([]);
  const nu = nastaFraga(svar, !!pass);
  const alla = fragorna(svar, !!pass);
  const upp = () => rulle.current?.scrollTo({ y: 0, animated: false });
  const svara = (f: Falt, varde: Svar[Falt]) => { kannVal(); sattSvar((s) => ({ ...s, [f]: varde })); sattGangna((g) => [...g.filter((x) => x !== f), f]); if (f === "for") sattSort(null); upp(); };
  const andra = (f: Falt) => { sattSvar(({ [f]: _, ...s }) => s); sattGangna((g) => g.filter((x) => x !== f)); upp(); };
  const senaste = gangna.at(-1);
  const par = pass?.par ?? (svar.storlek ? brukar(svar.storlek) : null);
  const tre = (max: number | null) => valjTre(skor, { for: svar.for!, till: alla.includes("till") ? (svar.till ?? null) : null, max }, (s) => sitsen(s, par), sort);

  const huvud = (rubrik: string, text?: string) => (
    <View style={stil.huvud}>
      <Text farg="tyst">{t("valj.steg", { nr: nu ? alla.indexOf(nu) + 1 : 1, antal: alla.length })}</Text>
      <Text sort="rubrik" accessibilityLiveRegion="polite">{rubrik}</Text>
      {text && <Text>{text}</Text>}
    </View>
  );
  const ram = (innehall: ReactNode) => <Skarm ref={rulle} utanFlikar><Topprad tillbaka={senaste ? () => andra(senaste) : undefined} />{innehall}</Skarm>;
  const foto = Math.min(width * 0.62, height * 0.3);

  if (!svar.for || nu === "for") {
    const halv = (width - 3) / 2, hojd = Math.max(116, Math.min(220, (height - kant.top - kant.bottom - 180) / 4)) * Math.max(1, fontScale * 0.8);
    return ram(<>
      {huvud(t("valj.for.rubrik"))}
      <View style={stil.platser}>
        {tillfallen.map((x, i) => (
          <Tryck key={x} ner={0.985} accessibilityLabel={t(`meny.tillfalle.${x}.namn`)} onPress={() => svara("for", x)} style={{ width: i ? halv : width, height: hojd, justifyContent: "flex-end" }}>
            <Bild source={platser[x][0]} contentPosition={punkten(platser[x][1])} style={StyleSheet.absoluteFill} accessible={false} />
            <View style={stil.morker} />
            <Text sort="stark" style={stil.plats}>{t(`meny.tillfalle.${x}.namn`)}</Text>
          </Tryck>
        ))}
      </View>
    </>);
  }

  if (nu === "till") {
    const sko = battre("marin"), farg = iFotot.find(([h]) => h === sko)![1];
    const i = fontScale > 1.3 ? 3 : 4, prov = (width - SIDA * 2 - 10 * (i - 1)) / i;
    return ram(<>
      <Byxor ton={plaggton.marin} sko={sko} bredd={width} hojd={foto} alt={t("valj.till.scen", { plagg: t("matcha.byxor.marin"), sko: t(`matcha.skor.${farg}`) })} />
      {huvud(t("valj.till.rubrik"), t("valj.till.text"))}
      <View style={stil.prover}>
        {plaggen.map((p: Plagg) => (
          <Tryck key={p} accessibilityLabel={t(`matcha.plagg.${p}`)} onPress={() => svara("till", p)} style={{ width: prov, minHeight: 48, gap: 4 }}>
            <Tyg ton={plaggton[p]} bredd={prov} /><Text sort="liten" style={stil.mitt}>{t(`matcha.plagg.${p}`)}</Text>
          </Tryck>
        ))}
      </View>
      <View style={stil.del}><Knapp sort="text" onPress={() => svara("till", null)}>{t("valj.till.hoppa")}</Knapp></View>
    </>);
  }

  if (nu === "storlek") {
    const storlekar = [...new Set(skor.flatMap((s) => s.storlekar.map((x) => x.eu)))].sort((a, b) => a - b);
    return ram(<>
      <Bild source={scener.fotpass} contentPosition={punkten([40, 40])} style={{ width, height: foto }} accessible={false} />
      {huvud(t("valj.storlek.rubrik"), t("valj.storlek.text"))}
      <View style={stil.siffror}>{storlekar.map((x) => <Siffra key={x} valj={() => svara("storlek", x)}>{skrivTal(x)}</Siffra>)}</View>
      <View style={[stil.del, { gap: 0 }]}>
        <Knapp sort="text" onPress={() => router.push({ pathname: "/fotpass", params: { fran: "valj" } })}>{t("valj.storlek.mat")}</Knapp>
        <Knapp sort="text" onPress={() => svara("storlek", null)}>{t("valj.storlek.hoppa")}</Knapp>
      </View>
    </>);
  }

  if (nu === "max") return ram(<>
    <Bild source={scener.disk} contentPosition={punkten([60, 90])} style={{ width, height: foto }} accessible={false} />
    {huvud(t("valj.max.rubrik"), t("valj.max.text"))}
    <View style={stil.del}>
      {[...pristak, null].map((tak) => <Prisrad key={tak ?? 0} text={tak ? t("valj.max.hogst", { pris: visaPris({ belopp: tak, valuta: "SEK" }) }) : t("valj.max.fritt")} antal={t("valj.max.antal", { antal: tre(tak).antal })} valj={() => svara("max", tak)} />)}
    </View>
  </>);

  const { val, stammer, sorter } = tre(svar.max ?? null);
  const [forst, ...fler] = val;
  const dina: [Falt, string][] = alla.map((f) => [f,
    f === "for" ? t(`meny.tillfalle.${svar.for!}.namn`)
    : f === "till" ? (svar.till ? t(`matcha.plagg.${svar.till}`) : t("valj.svar.klader"))
    : f === "storlek" ? (svar.storlek ? t("valj.svar.storlek", { storlek: skrivTal(svar.storlek) }) : t("valj.svar.fotter"))
    : svar.max ? t("valj.max.hogst", { pris: visaPris({ belopp: svar.max, valuta: "SEK" }) }) : t("valj.svar.fritt")]);
  const andrarad = (
    <View style={{ gap: 8 }}>
      <Text sort="liten" farg="tyst">{t("valj.svar.dina")}</Text>
      <View style={stil.lappar}>
        {dina.map(([f, text]) => <Lapp key={f} etikett={t("valj.svar.andra", { svar: text })} gor={() => andra(f)}>{text}</Lapp>)}
        {pass && <Lapp gor={() => router.push({ pathname: "/fotpass", params: { fran: "valj" } })}>{langdrad(pass.par)}</Lapp>}
      </View>
    </View>
  );
  if (!forst) return ram(<View style={stil.del}><Text sort="rubrik">{t("valj.svar.tomt")}</Text>{andrarad}</View>);

  const { sko } = forst;
  const b = par ? basta(sko, par) : null;
  const storlek = b && sko.storlekar.find((x) => x.eu === b.storlek.eu);
  const dom = par && storlek?.matt ? doma(sko, storlek, par) : null;
  const tillSkon = () => router.push({ pathname: "/sko/[handle]", params: { handle: sko.handle, ...(b && !pass && { storlek: String(b.storlek.eu) }) } });
  return ram(<>
    <Tryck ner={0.985} accessibilityRole="link" accessibilityLabel={t("valj.svar.se", { namn: sko.namn })} onPress={tillSkon}>
      <Skobild sko={sko} bredd={width} hojd={Math.min(width, height * 0.42)} alt={sko.alt[sprak]} />
    </Tryck>
    <View style={[stil.del, { paddingTop: 20 }]}>
      {!stammer && <Text sort="ingress">{t("valj.svar.narmast")}</Text>}
      <Text sort="hero" accessibilityLiveRegion="polite">{t("valj.svar.rubrik", { namn: sko.namn })}</Text>
      <Skallista rader={skalen(forst, svar, par)} />
      <Knapp onPress={tillSkon}>{b ? t("valj.svar.seI", { namn: sko.namn, storlek: skrivTal(b.storlek.eu) }) : t("valj.svar.se", { namn: sko.namn })}</Knapp>
      {andrarad}
      {sorter.length > 1 && (
        <View style={{ gap: 8 }}>
          <Text sort="liten" farg="tyst">{t("valj.svar.sort")}</Text>
          <Val etikett={t("valj.svar.sort")} val={[["alla", t("valj.svar.allaSorter")] as const, ...sorter.map((k) => [k, t(`kategori.${k}`)] as const)]} valda={[sort ?? "alla"]} valj={(k) => { kannVal(); sattSort(k === "alla" ? null : (k as Kategori)); upp(); }} />
        </View>
      )}
    </View>
    {dom && (
      <Ljus namn="rontgen">
        <Panel>
          <Uppifran fot={langstaFoten(par!).fot.langd} sko={mattFor(storlek!).inreLangd} storlek={storlek!.eu} langd={width} form={ovanform(sko.typ, sko.material.ovandel)} />
          <View style={stil.del}>
            <Text sort="mellan">{t("valj.svar.sitter")}</Text>
            <Text>{pass && `${t(`passning.${dom.passning}`, { storlek: skrivTal(storlek!.eu) })}. `}{dom.luft >= 0 ? t("passning.luftLika", { mm: skrivTal(dom.luft) }) : t("passning.ingenLuft", { mm: skrivTal(-dom.luft) })}</Text>
            <Text sort="liten" farg="tyst">{t("passning.ingenRontgen")}</Text>
          </View>
        </Panel>
      </Ljus>
    )}
    {fler.length > 0 && (
      <View style={{ paddingTop: 32 }}>
        <Text sort="rubrik" style={[stil.del, { paddingBottom: 14 }]}>{t("valj.svar.eller", { antal: fler.length })}</Text>
        <View style={stil.par}>{fler.map((v, i) => <Skokort key={v.sko.handle} sko={v.sko} bredd={fler.length === 2 ? (width - 2) / 2 : width} plats={fler.length === 1 ? "hel" : i ? "hoger" : "vanster"} />)}</View>
      </View>
    )}
    <View style={[stil.del, { gap: 0, paddingTop: 12 }]}>
      <Knapp sort="text" onPress={() => { sattSvar({}); sattGangna([]); sattSort(null); upp(); }}>{t("valj.svar.omigen")}</Knapp>
      <Knapp sort="text" onPress={() => router.navigate("/fraga")}>{t("valj.svar.fraga")}</Knapp>
    </View>
  </>);
}

function Panel({ children }: { children: ReactNode }) {
  return <View style={{ backgroundColor: useLjus().botten, paddingVertical: 24, gap: 12, marginTop: 32 }}>{children}</View>;
}
function Siffra({ children, valj }: { children: string; valj: () => void }) {
  const ljus = useLjus();
  return <Tryck onPress={valj} style={[stil.siffra, { borderColor: ljus.falt }]}><Text sort="stark">{children}</Text></Tryck>;
}
function Lapp({ children, etikett, gor }: { children: string; etikett?: string; gor: () => void }) {
  const ljus = useLjus();
  return <Tryck accessibilityLabel={etikett} onPress={gor} style={[stil.lapp, { borderColor: ljus.falt }]}><Text sort="knapp">{children}</Text></Tryck>;
}
function Prisrad({ text, antal, valj }: { text: string; antal: string; valj: () => void }) {
  const ljus = useLjus();
  return <Tryck ner={0.985} accessibilityLabel={`${text}. ${antal}`} onPress={valj} style={[stil.pris, { borderTopColor: ljus.kant }]}><Text sort="stark" style={stil.vaxer}>{text}</Text><Text farg="tyst">{antal}</Text></Tryck>;
}
function Skallista({ rader }: { rader: string[] }) {
  const ljus = useLjus();
  return <View>{rader.map((r) => <View key={r} style={[stil.skal, { borderTopColor: ljus.kant }]}><Text>{r}</Text></View>)}</View>;
}

const stil = StyleSheet.create({
  huvud: { paddingHorizontal: SIDA, paddingTop: 18, paddingBottom: 18, gap: 6 },
  del: { paddingHorizontal: SIDA, gap: 18 },
  platser: { flexDirection: "row", flexWrap: "wrap", gap: 3 },
  /* Mörkret finns bara för att namnet ska gå att läsa. */
  morker: { ...StyleSheet.absoluteFill, backgroundImage: "linear-gradient(rgba(5, 15, 51, 0) 40%, rgba(5, 15, 51, 0.74))" },
  plats: { color: "#FFFFFF", paddingHorizontal: 14, paddingBottom: 12 },
  prover: { flexDirection: "row", flexWrap: "wrap", columnGap: 10, rowGap: 12, paddingHorizontal: SIDA, paddingBottom: 8 },
  mitt: { textAlign: "center" },
  siffror: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: SIDA, paddingBottom: 12 },
  siffra: { flexGrow: 1, flexBasis: "17%", maxWidth: "24%", minHeight: 52, alignItems: "center", justifyContent: "center", borderWidth: 2, borderRadius: 6 },
  pris: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 62, paddingVertical: 10, borderTopWidth: 1 },
  vaxer: { flex: 1 },
  skal: { borderTopWidth: 1, paddingVertical: 12 },
  lappar: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  lapp: { minHeight: 48, justifyContent: "center", paddingHorizontal: 16, paddingVertical: 8, borderWidth: 2, borderRadius: 6 },
  par: { flexDirection: "row", gap: 2 },
});
