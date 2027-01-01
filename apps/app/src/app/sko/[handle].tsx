import { ovanform } from "@kardua/design";
import { langstaFoten } from "@kardua/passform";
import { lampan, MITT, plaggTill, plaggton, type Fargnyckel, type Helsko, type Sko } from "@kardua/shopify";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Linking, Share, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DeladBild } from "@/komponenter/DeladBild";
import { Domtext } from "@/komponenter/Dom";
import { Fargval } from "@/komponenter/Fargval";
import { Knapp } from "@/komponenter/Knapp";
import { Lampa } from "@/komponenter/Lampa";
import { Ljus, useLjus } from "@/komponenter/Ljus";
import { Narbilder } from "@/komponenter/Narbilder";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Storlekar } from "@/komponenter/Storlekar";
import { Struken } from "@/komponenter/Struken";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Tryck } from "@/komponenter/Tryck";
import { Tyg } from "@/komponenter/Tyg";
import { Uppgifter } from "@/komponenter/Uppgifter";
import { Uppifran } from "@/komponenter/Uppifran";
import { bild } from "@/lib/bilder";
import { leveransdag, skopris, visaDag, visaPris } from "@/lib/form";
import { fotkant } from "@/lib/foten";
import { laggIKorgen, useKorg } from "@/lib/korg";
import { gilla, useArGillad, useFotpass, useHylla } from "@/lib/kund";
import { kannKlart, kannVal } from "@/lib/kann";
import { basta, exempelfot, harMatt, mattFor, motHyllan, narmast } from "@/lib/passa";
import { pagolvet, skolank } from "@/lib/sajten";
import { sag } from "@/lib/senast";
import { useHelsko } from "@/lib/helsko";
import { useSkor } from "@/lib/skor";
import { rada, skrivTal, sprak, t, tfri, versal } from "@/lib/texter";
import { useVagTillbaka } from "@/lib/vagtillbaka";
import { medSkor } from "@/komponenter/Butiken";
import { Skobild } from "@/komponenter/Skobild";
import { Bevaka } from "@/komponenter/Bevaka";

export default medSkor(Skosida);
function Skosida() {
  const { handle, storlek } = useLocalSearchParams<{ handle: string; storlek?: string }>();
  const router = useRouter();
  const sko = useSkor().find((s) => s.handle === handle);
  if (sko) return <Skon key={sko.handle} sko={sko} fran={sko.storlekar.find((s) => String(s.eu) === storlek)?.eu ?? null} />;
  return (
    <Skarm utanFlikar>
      <Topprad />
      <View style={stil.del}>
        <Text sort="rubrik">{t("app.sko.finnsInte")}</Text>
        <Knapp onPress={() => router.replace("/")}>{t("app.sidan.hem")}</Knapp>
      </View>
    </Skarm>
  );
}

function Skon({ sko, fran }: { sko: Sko; /** Storleken från Provrundan. */ fran: number | null }) {
  const router = useRouter();
  const kant = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const lugnt = useReducedMotion();
  const pass = useFotpass();
  const hylla = useHylla();
  const butiken = useSkor();
  const { jobbar, fel } = useKorg();
  const { hela, fel: helaFel, igen } = useHelsko(sko.handle);
  const rulle = useRef<ScrollViewInstance>(null);
  const storlekarna = useRef(0);
  const [lagger, sattLagger] = useState(false);
  const [hel, sattHel] = useState(false);
  /* På fotot har knapparna egen botten. När fotot är förbi får hela raden det, annars ligger de mitt i texten. */
  const [forbi, sattForbi] = useState(false);
  useEffect(() => sag(sko.handle), [sko.handle]);
  /* Valet gäller fötterna det gjordes för. Mäter kunden sig efteråt är det förslaget efter de riktiga måtten som visas. */
  const [val, sattVal] = useState<{ eu: number; pass: typeof pass; korgen: "klar" | "fel" | null } | null>(fran === null ? null : { eu: fran, pass, korgen: null });
  const giltigt = val?.pass === pass ? val : null;
  const korgen = giltigt?.korgen ?? null;

  const par = pass?.par ?? exempelfot;
  const forslag = pass ? basta(sko, pass.par) : null;
  const eu = giltigt?.eu ?? forslag?.storlek.eu ?? null;
  const storlek = sko.storlekar.find((s) => s.eu === eu) ?? null;
  const pris = skopris(sko, eu);
  /* Utan vald storlek visas den som passar foten, så att bilden aldrig är tom. */
  const visad = storlek ?? narmast(sko, par);
  const rontgen = bild(sko.bilder.rontgen, width);
  /* Kameran finns på sajten. Skon ställs på golvet i den storlek som visas här. */
  const golv = pagolvet(sko, visad.eu);
  const lank = skolank(sko, storlek?.eu ?? null);
  const egen = motHyllan(hylla, butiken, sko, visad);
  const slut = storlek !== null && !storlek.iLager;
  /* Är storleken slut är skon ändå inte en återvändsgränd: samma sort först, annars allt som finns i storleken. */
  const iStorleken = slut ? butiken.filter((s) => s.handle !== sko.handle && s.storlekar.some((x) => x.eu === storlek.eu && x.iLager)) : [];
  const sammaSort = iStorleken.filter((s) => s.kategori === sko.kategori);
  const andraMed = (sammaSort.length ? sammaSort : iStorleken).map((s) => s.handle);
  const koptext = !storlek ? t("produkt.valjStorlek") : t("produkt.lagg", { storlek: skrivTal(storlek.eu) });
  const dagbild = rontgen
    ? <DeladBild handle={sko.handle} source={bild(sko.bilder.dag, width)} style={{ width, height: width }} accessibilityLabel={sko.alt[sprak]} />
    : <Skobild sko={sko} bredd={width} delad={sko.handle} plats={MITT} alt={sko.alt[sprak]} />;

  const lagg = async () => {
    /* Knappen är aldrig död. Saknas storleken visar den var man väljer. */
    if (!storlek) return rulle.current?.scrollTo({ y: Math.max(0, storlekarna.current - kant.top - 12), animated: !lugnt });
    sattLagger(true);
    const ok = await laggIKorgen(storlek.variantId);
    sattLagger(false);
    sattVal({ eu: storlek.eu, pass, korgen: ok ? "klar" : "fel" });
    if (ok) kannKlart();
  };

  return (
    <Skarm
      ref={rulle}
      utanTopp
      utanFlikar
      rullad={(y) => sattForbi(y > width - kant.top - 64)}
      over={<>{forbi && <Rad namn={sko.namn} topp={kant.top} />}<Tillbaka topp={kant.top} /><Gilla sko={sko} topp={kant.top} /></>}
      fot={
        korgen === "klar"
          ? <View style={stil.knappar}><Text sort="stark" accessibilityLiveRegion="polite" style={stil.vaxer}>{t("produkt.iKorgen")}</Text><Knapp onPress={() => router.push("/korg")}>{t("app.sko.oppnaKorg")}</Knapp></View>
          : slut ? (
            <View style={{ gap: 10 }}>
              <Text sort="liten" farg="tyst">{t("passning.slut", { storlek: skrivTal(storlek.eu) })}</Text>
              <Bevaka key={storlek.eu} handle={sko.handle} eu={storlek.eu} />
              <Knapp av={!andraMed.length} onPress={() => router.dismissTo({ pathname: "/", params: { urval: andraMed.join(","), klarar: undefined, visa: undefined } })}>{t("app.sko.andraI", { storlek: skrivTal(storlek.eu) })}</Knapp>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {korgen === "fel" && <Text sort="liten" farg="fel" accessibilityRole="alert">{t(`korg.fel.${fel ?? "korg"}`)}</Text>}
              <Knapp av={jobbar} onPress={lagg}>{lagger ? t("korg.lagger") : koptext}</Knapp>
            </View>
          )
      }
    >
      <View>
        {rontgen ? (
          <Lampa bredd={width} hojd={width} hel={hel} {...lampan(sko)} fot={fotkant(sko.typ)} dag={dagbild} rontgen={rontgen} altRontgen={t("produkt.altRontgen", { namn: sko.namn })} />
        ) : dagbild}
      </View>
      {rontgen && (
        <View style={stil.under}>
          <Text sort="liten" farg="tyst" style={stil.vaxer}>{hel ? `${t("produkt.altRontgen", { namn: sko.namn })}.` : t(lugnt ? "app.sko.lampa" : "produkt.draLampan")}</Text>
          <Knapp sort="ram" onPress={() => sattHel(!hel)} etikett={t(hel ? "rontgen.dagsljus" : "rontgen.hela")}>{t(hel ? "produkt.dagsljus" : "produkt.genomlys")}</Knapp>
        </View>
      )}

      <View style={[stil.del, !rontgen && { paddingTop: 24 }]} onLayout={(e) => { storlekarna.current = e.nativeEvent.layout.y; }}>
        <View style={{ gap: 4 }}>
          <View style={stil.namn}>
            <Text sort={sko.namn.length > 34 ? "mellan" : "rubrik"} accessibilityRole="header">{sko.namn}</Text>
            <View style={stil.pris}>
              {pris.fore && <Struken accessibilityLabel={`${t("pris.forut")} ${pris.fore}`}>{pris.fore}</Struken>}
              <Text sort="mellan" accessibilityRole="none">{pris.nu}</Text>
            </View>
          </View>
          <Text farg="tyst">{sko.rubrik[sprak]}</Text>
          {sko.omdomen && <Text>{t("produkt.betyg", { snitt: skrivTal(sko.omdomen.snitt), antal: sko.omdomen.antal })}</Text>}
          {sko.lagstaPris30 && !storlek?.pris && <Text sort="liten" farg="tyst">{t("produkt.lagsta30", { pris: visaPris(sko.lagstaPris30) })}{sko.forePris && sko.forePris.belopp > sko.lagstaPris30.belopp ? ` ${t("produkt.ordinarie", { pris: visaPris(sko.forePris) })}` : ""}</Text>}
        </View>
        {/* Den valda storleken följer med till den andra färgen, och domen räknas om för den. */}
        <Fargval sko={sko} skor={butiken} valj={(n) => router.setParams({ handle: n, storlek: giltigt ? String(giltigt.eu) : undefined })} />
        <View style={{ gap: 4 }}>
          <Text sort="stark" accessibilityRole="header">{t("passning.storlek")}</Text>
          <Storlekar sko={sko} eu={eu} sitter={forslag?.passning === "sitter" ? forslag.storlek.eu : null} valj={(n) => sattVal({ eu: n, pass, korgen: null })} />
        </View>
      </View>

      <Ljus namn="rontgen">
        <Panel>
          {visad.matt && <Uppifran fot={langstaFoten(par).fot.langd} sko={mattFor(visad).inreLangd} storlek={visad.eu} langd={width} form={ovanform(sko.typ, sko.material.ovandel)} />}
          <View style={stil.dom}>
            <Domtext sko={sko} storlek={visad} par={par} exempel={!pass} />
            {egen && <Text>{t(`passning.egen_${egen.mm > 0 ? "langre" : egen.mm < 0 ? "kortare" : "lika"}`, { mm: Math.abs(egen.mm), namn: egen.namn, eu: skrivTal(egen.eu), svar: egen.svar })}{egen.raknad ? ` ${t("passning.egen_raknad", { namn: egen.namn })}` : ""}</Text>}
            {!pass && harMatt(sko) && <Knapp sort="ram" onPress={() => router.push({ pathname: "/fotpass", params: { fran: "skon" } })}>{t("produkt.matDig")}</Knapp>}
          </View>
        </Panel>
      </Ljus>

      <Narbilder namn={sko.namn} foton={(hela ?? sko).bilder.nara} />

      <View style={[stil.del, { paddingTop: 28 }]}>
        {hela && <View>{hela.beskrivning[sprak].split("\n").filter(Boolean).map((s, i) => <Text key={i} style={{ marginTop: !i ? 0 : s.startsWith("– ") ? 4 : 14 }}>{s}</Text>)}</View>}
          {helaFel && !hela && (
            <View style={{ alignItems: "flex-start", gap: 4 }}>
              <Text accessibilityRole="alert">{t("app.sko.resten")}</Text>
              <Knapp sort="text" onPress={igen}>{t("gemensamt.forsokIgen")}</Knapp>
            </View>
          )}
          <View>
            {sko.bilder.fri && <Knapp sort="text" onPress={() => router.dismissTo({ pathname: "/studion", params: { sko: sko.handle } })}>{t("produkt.prova")}</Knapp>}
            <Knapp sort="text" onPress={() => router.push({ pathname: "/jamfor", params: { a: sko.handle } })}>{t("app.jamfor.med")}</Knapp>
            {golv && <Knapp sort="text" lank onPress={() => void Linking.openURL(golv)}>{t("golvet.knapp")}</Knapp>}
            {lank && <Knapp sort="text" etikett={`${t("gemensamt.dela")} ${sko.namn}`} onPress={() => void Share.share(process.env.EXPO_OS === "ios" ? { message: `${sko.namn}, ${sko.rubrik[sprak]}`, url: lank } : { message: `${sko.namn}, ${sko.rubrik[sprak]}\n${lank}` }).catch(() => {})}>{t("gemensamt.dela")}</Knapp>}
          </View>
        {sko.farg && <Gartill farg={sko.farg} />}
        <Fakta sko={sko} />
        {hela && <Tillverkaren sko={hela} />}
        <Text sort="liten" farg="tyst">
          {sko.exempel ? t("app.sko.exempel") : `${sko.leveransdagar ? `${t("produkt.hosDig", { dag: visaDag(leveransdag(sko.leveransdagar[1])) })} ` : ""}${t("korg.oppetKop")}`}
        </Text>
      </View>
    </Skarm>
  );
}

/** Raden överst när fotot är förbi, med skons namn mellan knapparna. */
function Rad({ namn, topp }: { namn: string; topp: number }) {
  const ljus = useLjus();
  return <View style={[stil.toppen, { height: topp + 64, paddingTop: topp, backgroundColor: ljus.botten, borderBottomColor: ljus.kant }]}><Text sort="stark" numberOfLines={1} accessibilityElementsHidden importantForAccessibility="no">{namn}</Text></View>;
}

/** Vägen tillbaka ligger på bilden, på egen botten så att den alltid går att läsa. */
function Tillbaka({ topp }: { topp: number }) {
  const router = useRouter();
  const ljus = useLjus();
  useVagTillbaka();
  return (
    <Tryck onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={[stil.platta, { left: SIDA, top: topp + 8, backgroundColor: ljus.botten }]}>
      <Text sort="knapp">{t("gemensamt.tillbaka")}</Text>
    </Tryck>
  );
}

/** Samma lista som i Svep. De gillade finns i fliken Skor. */
function Gilla({ sko, topp }: { sko: Sko; topp: number }) {
  const ljus = useLjus();
  const ja = useArGillad(sko.handle);
  return (
    <Tryck
      accessibilityLabel={t("app.sko.gilla", { namn: sko.namn })}
      accessibilityState={{ selected: ja }}
      aria-pressed={ja}
      onPress={() => { kannVal(); gilla(sko.handle, !ja); }}
      style={[stil.platta, { right: SIDA, top: topp + 8, backgroundColor: ja ? ljus.text : ljus.botten }]}
    >
      <Text sort="knapp" style={ja && { color: ljus.botten }}>{t(ja ? "produkt.gillad" : "produkt.gilla")}</Text>
    </Tryck>
  );
}

/** Tygproverna som skofärgen går bäst till. Ett tryck visar plagget i fotot, med alla skor som går till. */
function Gartill({ farg }: { farg: Fargnyckel }) {
  const router = useRouter();
  return (
    <View style={{ gap: 10 }}>
      <Text sort="stark" accessibilityRole="header">{t("matcha.gartill")}</Text>
      <View style={stil.prover}>
        {plaggTill(farg).slice(0, 6).map((p) => (
          <Tryck key={p} accessibilityRole="link" accessibilityLabel={t(`matcha.plagg.${p}`)} onPress={() => router.push({ pathname: "/matcha", params: { farg: p } })} style={stil.prov}>
            <Tyg ton={plaggton[p]} bredd={64} />
            <Text sort="liten">{t(`matcha.plagg.${p}`)}</Text>
          </Tryck>
        ))}
      </View>
    </View>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return <View style={{ backgroundColor: useLjus().botten, paddingVertical: 24, gap: 12 }}>{children}</View>;
}

/** Vem som har gjort skon och vem som svarar för den i EU. Det ska stå vid varje vara som säljs på distans. */
function Tillverkaren({ sko }: { sko: Helsko }) {
  const kontakt = (k: Helsko["tillverkare"]) => (k ? `${k.namn}, ${k.adress}, ${k.epost}` : t("produkt.saknasUppgift"));
  return (
    <View style={{ gap: 10 }}>
      <Text sort="stark" accessibilityRole="header">{t("produkt.tillverkare")}</Text>
      <Uppgifter rader={[[t("produkt.tillverkadAv"), kontakt(sko.tillverkare)], [t("produkt.ansvarig"), kontakt(sko.ansvarigEu)]]} />
    </View>
  );
}

function Fakta({ sko }: { sko: Sko }) {
  const m = (k: string | null) => tfri(`material.${k ?? "saknas"}`);
  /* Raden under namnet brukar redan säga vilken läst det är. En gång räcker. */
  const last = sko.last ? t(`passning.last_${sko.last}`) : t("jamfor.saknas");
  return (
    <Uppgifter
      rader={[
        [t("produkt.gjordFor"), versal(rada([...sko.underlag.map((u) => t(`underlag.${u}`)), ...sko.vader.map((v) => t(`vader.${v}`))].map((s) => s.toLowerCase()))) || t("jamfor.saknas")],
        [t("produkt.ovandel"), m(sko.material.ovandel)],
        [t("jamfor.sula"), m(sko.material.yttersula)],
        ...(sko.rubrik[sprak].toLowerCase().includes(last.toLowerCase()) ? [] : [[t("butik.falt.last"), last] as const]),
        [t("jamfor.klack"), sko.klackMm === null ? t("jamfor.saknas") : t("gemensamt.mm", { tal: sko.klackMm })],
      ]}
    />
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 24, paddingBottom: 24 },
  under: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, paddingHorizontal: SIDA, paddingVertical: 14 },
  vaxer: { flex: 1, minWidth: 140 },
  knappar: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 },
  namn: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", columnGap: 16 },
  pris: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  prover: { flexDirection: "row", flexWrap: "wrap", columnGap: 18, rowGap: 12 },
  prov: { minWidth: 64, minHeight: 48, gap: 4 },
  dom: { paddingHorizontal: SIDA, gap: 16 },
  toppen: { position: "absolute", left: 0, right: 0, top: 0, alignItems: "center", justifyContent: "center", paddingHorizontal: 118, borderBottomWidth: StyleSheet.hairlineWidth },
  platta: { position: "absolute", minHeight: 48, paddingHorizontal: 16, justifyContent: "center", borderRadius: 6 },
});
