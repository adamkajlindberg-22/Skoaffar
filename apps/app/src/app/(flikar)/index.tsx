import { blanda, paVaggen, sokLista, sorterI, type Kategori, type Sko, type Tillfalle } from "@kardua/shopify";
import { useLocalSearchParams, useRouter, useScrollToTop } from "expo-router";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { FlatList, ScrollView, Share, StyleSheet, useWindowDimensions, View, type FlatListInstance } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bild } from "@/komponenter/Bild";
import { Erbjudandet } from "@/komponenter/Erbjudandet";
import { Falt } from "@/komponenter/Falt";
import { Knapp } from "@/komponenter/Knapp";
import { Lampa } from "@/komponenter/Lampa";
import { Ljus, useLjus } from "@/komponenter/Ljus";
import { Reglage } from "@/komponenter/Reglage";
import { Klockyta, SIDA, Statusrad } from "@/komponenter/Skarm";
import { Skokort } from "@/komponenter/Skokort";
import { Sortrad } from "@/komponenter/Sortrad";
import { Skovagg } from "@/komponenter/Skovagg";
import { Text } from "@/komponenter/Text";
import { Tillfallen, Tillfallsrad } from "@/komponenter/Tillfallen";
import { Tryck } from "@/komponenter/Tryck";
import { Val } from "@/komponenter/Val";
import { bild, scener } from "@/lib/bilder";
import { listbrist } from "@/lib/brist";
import { sockelns } from "@/lib/foten";
import { skopris } from "@/lib/form";
import { kannVal } from "@/lib/kann";
import { useAntalVaror } from "@/lib/korg";
import { useFotpass, useGillade } from "@/lib/kund";
import { delaUpp } from "@/lib/passa";
import { arKrav, somKlarar } from "@/lib/resa";
import { onskelank } from "@/lib/sajten";
import { useNyss } from "@/lib/senast";
import { useSkor } from "@/lib/skor";
import { visaAppen } from "@/lib/start";
import { t } from "@/lib/texter";
import { Skobild } from "@/komponenter/Skobild";
import { Ingaskor } from "@/komponenter/Butiken";

/** Så många skor visas först när ingen har valt något. Resten kommer med ett tryck, så att slutet av sidan går att nå. */
const FORST = 24;

/** En stor bild, sedan två bredvid varandra. Med stor text står korten under varandra. */
function rader(skor: readonly Sko[], enspalt: boolean): Sko[][] {
  if (enspalt) return skor.map((s) => [s]);
  const ut: Sko[][] = [];
  for (let i = 0; i < skor.length; ) {
    const antal = ut.length % 2 === 0 ? 1 : 2;
    ut.push(skor.slice(i, i + antal));
    i += antal;
  }
  return ut;
}

export default function Skor() {
  const skor = useSkor();
  const pass = useFotpass();
  const antal = useAntalVaror();
  const { width, fontScale } = useWindowDimensions();
  const kant = useSafeAreaInsets();
  const router = useRouter();
  const lugnt = useReducedMotion();
  const lista = useRef<FlatListInstance>(null);
  useScrollToTop(lista);
  const { visa, klarar, urval: valda } = useLocalSearchParams<{ visa?: string; klarar?: string; urval?: string }>();
  /* Den som kommer från Packa eller Dagens skor ser skorna som klarar det som saknades. */
  const krav = arKrav(klarar) ? klarar : null;
  const [text, sattText] = useState("");
  const [sitter, sattSitter] = useState(true);
  const [sort, sattSort] = useState<Kategori | null>(null);
  const [helaListan, visaHela] = useState(false);
  /* Den som kommer från ett verktyg vill se det svaret. En gammal sökning får inte ligga kvar och göra listan tom. */
  const hit = `${klarar ?? ""}|${valda ?? ""}`;
  const [forra, sattForra] = useState(hit);
  if (forra !== hit) { sattForra(hit); sattText(""); sattSort(null); }
  const fraga = useDeferredValue(text.trim());

  /* Skorna två personer båda gillade i Svep. */
  const utvalda = valda?.split(",").filter((h) => skor.some((s) => s.handle === h)) ?? [];
  const urval = utvalda.length ? skor.filter((s) => utvalda.includes(s.handle)) : krav ? somKlarar(skor, krav) : skor;
  /* Sorterna visas när hela butiken är framme. Utan val blandas de, så att bredden syns direkt. */
  const hela = !fraga && !krav && !utvalda.length && visa !== "gillade";
  const vagg = paVaggen(skor);
  const traffar = fraga ? sokLista(urval, fraga) : !hela ? urval : sort ? skor.filter((s) => s.kategori === sort) : blanda(skor);
  /* De gillade visas alltid, även de som inte sitter. Det står på varje sko. */
  const bara = visa === "gillade";
  const gillade = useGillade();
  const { visas, dolda, utanMatt } = bara ? { visas: gillade.flatMap((h) => traffar.find((s) => s.handle === h) ?? []), dolda: 0, utanMatt: 0 } : delaUpp(traffar, pass?.par ?? null, sitter && !utvalda.length);
  const onskan = bara && gillade.length ? onskelank(gillade, pass?.par ?? null) : null;
  /* Några till är inget att trycka för. */
  const kortad = hela && !sort && !helaListan && visas.length > FORST + 6;
  const data = rader(kortad ? visas.slice(0, FORST) : visas, fontScale > 1.4 || width < 340);
  const svepEfter = !hela || sort ? -1 : Math.min(1, data.length - 1);
  const brist = fraga ? listbrist(skor, fraga, visas) : null;
  const rad = [brist, pass && !bara && doltext(sitter, dolda, utanMatt), skor[0]?.exempel && t("gemensamt.exempel")].filter(Boolean).join(" ");
  const rensa = () => { sattText(""); if (krav || utvalda.length) router.setParams({ klarar: undefined, urval: undefined }); };
  useEffect(() => { if (pass) visaAppen(); }, [pass]);
  /* Från väggen och genvägarna hamnar man vid svaret, med sökrutan överst. */
  const rubriken = useRef(0);
  const tillSvaret = () => lista.current?.scrollToOffset({ offset: Math.max(0, rubriken.current - kant.top), animated: !lugnt });
  useEffect(() => { if (hit !== "|") lista.current?.scrollToOffset({ offset: Math.max(0, rubriken.current - kant.top), animated: false }); }, [hit, kant.top]);
  const sokPa = (ord: string) => { sattSort(null); sattText(ord); tillSvaret(); };
  const goraNagot = (x: Tillfalle) => { kannVal(); sokPa(t(`meny.tillfalle.${x}.sok`)); };

  /* Klockan ligger först på fotot, sedan på den blå sockeln och sist på själva sidan. */
  const [rullat, sattRullat] = useState<"foto" | "sockel" | "sida">("foto");
  const under = pass ? "sida" : rullat;
  const ljus = useLjus();

  return (
    <View style={stil.full}>
      <Statusrad ljus={under === "sockel"} />
      <FlatList<Sko[]>
        ref={lista}
        data={data}
        onScroll={pass ? undefined : (e) => sattRullat(klockanPa(e.nativeEvent.contentOffset.y + kant.top / 2, width, fontScale))}
        scrollEventThrottle={32}
        keyExtractor={(r) => r.map((s) => s.handle).join()}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        /* Tre skärmar åt varje håll räcker. Fler än så är bara stora bilder i minnet. */
        initialNumToRender={2}
        maxToRenderPerBatch={3}
        windowSize={7}
        ListHeaderComponent={
          <View style={{ paddingTop: pass ? kant.top + 12 : 0 }}>
            {!pass && <Hero bredd={width} mat={() => router.push("/fotpass")} />}
            {!pass && vagg && <Skovagg vagg={vagg} bredd={width} valj={({ sort: s, gummi }) => { if (gummi) return sokPa(t("start.skovaggen.gummistovlar")); sattText(""); sattSort(s); tillSvaret(); }} />}
            {!pass && vagg && (
              <View style={stil.tillfallen}>
                <View style={stil.inledning}>
                  <Text sort="rubrik">{t("meny.tillfallen")}</Text>
                  <Text>{t("meny.tillfallenText")}</Text>
                </View>
                <Tillfallen bredd={width} valj={goraNagot} />
              </View>
            )}
            <View onLayout={(e) => { rubriken.current = e.nativeEvent.layout.y; }} style={[stil.huvud, !pass && { paddingTop: 32 }]}>
              <View style={stil.rubrikrad}>
                <Text sort={pass ? "rubrik" : "mellan"}>{t("butik.rubrik")}</Text>
                <View style={stil.genvag}>
                  {!bara && <Knapp sort="text" onPress={() => router.push("/valj")}>{t("valj.titel")}</Knapp>}
                  {!bara && gillade.length > 0 && <Knapp sort="text" onPress={() => router.setParams({ visa: "gillade", urval: undefined })}>{t("app.skor.gillade", { antal: gillade.length })}</Knapp>}
                  {antal > 0 && <Knapp sort="text" farg="lank" onPress={() => router.push("/korg")}>{t("app.skor.korg", { antal })}</Knapp>}
                </View>
              </View>
              <Falt etikett={t("sokning.etikett")} doldEtikett placeholder={t("sokning.platshallare")} value={text} onChangeText={sattText} returnKeyType="search" autoCorrect={false} enterKeyHint="search" />
              {hela && <Sortrad sorter={sorterI(skor)} vald={sort} valj={sattSort} />}
              {/* Den som har mätt sig kommer direkt till skorna, så där ligger fotona på en rad. */}
              {pass && vagg && hela && !sort && (
                <View style={stil.gora}>
                  <Text sort="stark" accessibilityRole="header">{t("meny.tillfallen")}</Text>
                  <Tillfallsrad valj={goraNagot} />
                </View>
              )}
              {hela && !sort && <Nyss skor={skor} />}
              {(fraga !== "" || krav || utvalda.length > 0) && traffar.length > 0 && (
                <View style={stil.svar}>
                  <Text farg="tyst" accessibilityLiveRegion="polite" style={stil.vaxer}>{[utvalda.length ? t("butik.urval", { antal: visas.length }) : t("sokning.antal", { antal: visas.length }), krav && !utvalda.length && t("packa.klarar", { vad: t(`packa.ord.${krav}`) })].filter(Boolean).join(". ")}</Text>
                  <Knapp sort="text" etikett={t("app.skor.visaIgen")} onPress={rensa}>{t("app.skor.rensa")}</Knapp>
                </View>
              )}
              {/* Vägen in till de gillade står i rubrikraden, så att skorna kommer högre upp. Här väljer man sig tillbaka. */}
              {bara && <Val etikett={t("app.skor.lista")} val={[["alla", t("butik.alla")], ["gillade", t("app.skor.gillade", { antal: gillade.length })]]} valda={[bara ? "gillade" : "alla"]} valj={(v) => router.setParams({ visa: v, urval: undefined })} />}
              {pass && !bara && !utvalda.length && traffar.length > 0 && <Reglage pa={sitter} satt={sattSitter} etikett={t("butik.sitter", { namn: "Du" })} hjalp={t("app.skor.sitterHjalp")} />}
              {rad !== "" && <Text sort="liten" farg="tyst" accessibilityLiveRegion="polite">{rad}</Text>}
            </View>
          </View>
        }
        ListEmptyComponent={
          !skor.length ? <View style={stil.huvud}><Ingaskor /></View>
          : (fraga || krav) && (!traffar.length || (bara && gillade.length > 0)) ? <Tomt text={t("sokning.inga")} knapp={t("app.skor.visaIgen")} gor={rensa} />
          : bara ? <Tomt text={t("butik.ingaGillade")} knapp={t("butik.tillSvep")} gor={() => router.push("/svep")} />
          : <Tomt text={fraga ? undefined : t("app.skor.ingetSitter")} knapp={t("butik.visaAlla", { antal: traffar.length })} gor={() => sattSitter(false)} />
        }
        ListFooterComponent={bara && visas.length > 0 ? <View style={stil.huvud}>{onskan && <Onskelista lank={onskan} matt={!!pass} />}<Knapp sort="ram" onPress={() => router.push("/svep")}>{t("app.skor.svep")}</Knapp></View> : hela && !sort ? <>{kortad && <View style={stil.fler}><Text sort="liten" farg="tyst">{t("butik.visar", { antal: FORST, alla: visas.length })}</Text><Knapp sort="ram" onPress={() => visaHela(true)}>{t("butik.visaFler", { antal: visas.length - FORST })}</Knapp></View>}<Erbjudandet bredd={width} /></> : undefined}
        renderItem={({ item, index }) => <Rad skor={item} bredd={width} svep={index === svepEfter} />}
      />
      {under !== "foto" && <Klockyta farg={under === "sockel" ? SOCKELBLA : ljus.botten} />}
    </View>
  );
}

/** Skicka skorna man har gillat till den som ska köpa dem. Rätt storlek syns på varje sko när måtten följer med. */
function Onskelista({ lank, matt }: { lank: string; matt: boolean }) {
  const titel = t("onskelista.titel");
  return (
    <View style={{ gap: 8 }}>
      <Text sort="stark">{t("onskelista.fraga")}</Text>
      <Text>{t(matt ? "onskelista.medMatt" : "onskelista.utanMatt")}</Text>
      <Knapp sort="ram" onPress={() => void Share.share(process.env.EXPO_OS === "ios" ? { message: titel, url: lank } : { message: `${titel}\n${lank}` }).catch(() => {})}>{t("onskelista.skicka")}</Knapp>
    </View>
  );
}

/** En eller två skor på rad, och efter de första vägen till Svep. */
function Rad({ skor, bredd, svep }: { skor: readonly Sko[]; bredd: number; svep: boolean }) {
  return (
    <>
      <View style={stil.par}>
        {skor.map((s, i) => <Skokort key={s.handle} sko={s} bredd={skor.length === 2 ? (bredd - 2) / 2 : bredd} plats={skor.length === 1 ? "hel" : i ? "hoger" : "vanster"} />)}
      </View>
      {svep && <Svepbild bredd={bredd} />}
    </>
  );
}

/** Skorna man tittade på nyss, så att vägen tillbaka till dem är ett tryck. */
function Nyss({ skor }: { skor: readonly Sko[] }) {
  const router = useRouter();
  const { fontScale } = useWindowDimensions();
  const visas = useNyss().flatMap((h) => skor.find((s) => s.handle === h) ?? []);
  const bredd = 104 * Math.min(fontScale, 1.5);
  if (!visas.length) return null;
  return (
    <View style={stil.gora}>
      <Text sort="stark" accessibilityRole="header">{t("app.skor.nyss")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={stil.rulle} contentContainerStyle={stil.genvagar}>
        {visas.map((s) => (
          <Tryck key={s.handle} accessibilityRole="link" accessibilityLabel={`${s.namn}. ${skopris(s).upplast}`} onPress={() => router.push({ pathname: "/sko/[handle]", params: { handle: s.handle } })} style={{ width: bredd, gap: 6 }}>
            <Skobild sko={s} bredd={bredd} />
            <Text sort="liten">{s.namn}</Text>
          </Tryck>
        ))}
      </ScrollView>
    </View>
  );
}

/** Hur många skor som är dolda, och varför. */
function doltext(sitter: boolean, dolda: number, utanMatt: number): string {
  if (!sitter) return t("app.skor.visarAlla");
  if (dolda === 0 && utanMatt > 0) return t("app.skor.doldaUtanMatt", { antal: utanMatt });
  return [dolda > 0 && t("app.skor.dolda", { antal: dolda }), utanMatt > 0 && t("butik.utanMatt", { antal: utanMatt })].filter(Boolean).join(" ");
}

/** Listan är tom. Det står varför, och det finns en väg vidare. */
function Tomt({ text, knapp, gor }: { text?: string; knapp: string; gor: () => void }) {
  return <View style={stil.huvud}>{text && <Text accessibilityLiveRegion="polite">{text}</Text>}<Knapp onPress={gor}>{knapp}</Knapp></View>;
}

/** Vägen till Svep, mellan skorna: två som möts på gatan. */
function Svepbild({ bredd }: { bredd: number }) {
  const router = useRouter();
  return (
    <View style={stil.svep}>
      <Bild source={scener.motas} style={{ width: bredd, height: bredd * 0.86 }} accessible={false} />
      <View style={[stil.huvud, stil.svepord]}>
        <Text sort="mellan">{t("svep.rubrik")}</Text>
        <Text>{t("app.skor.svepText")}</Text>
        <Knapp sort="ram" onPress={() => router.push("/svep")} style={{ alignSelf: "flex-start" }}>{t("app.skor.svep")}</Knapp>
      </View>
    </View>
  );
}

/** Sockelns egen blå, mätt i fotot. Ytan bakom klockan syns då inte mot den. */
const SOCKELBLA = "#1A31A3";
const herohojd = (bredd: number) => (bredd * 2116) / 1290;
/* Med stor text eller på en smal telefon får orden inte plats på sockeln. Då står de under bilden, och sockeln skärs av så att rubriken ändå syns direkt. */
const ordenUnder = (bredd: number, fontScale: number) => fontScale > 1.2 || bredd < 350;
const klockanPa = (y: number, bredd: number, fontScale: number) => {
  const hojd = herohojd(bredd);
  return y > hojd * (ordenUnder(bredd, fontScale) ? 0.6 : 1) ? "sida" : y > hojd * 0.53 ? "sockel" : "foto";
};

/** Första mötet: skon på sockeln, lampan över foten och en knapp. */
function Hero({ bredd, mat }: { bredd: number; mat: () => void }) {
  const [hel, sattHel] = useState(false);
  const { fontScale } = useWindowDimensions();
  const hojd = herohojd(bredd);
  const under = ordenUnder(bredd, fontScale);
  const ord = (
    <View style={under ? stil.under : [stil.pa, { height: hojd * 0.46 }]} pointerEvents="box-none">
      <View style={stil.ord} pointerEvents="none">
        <Text sort="hero">{t("start.hero.rubrik")}</Text>
        <Text>{t("start.hero.ingress")}</Text>
      </View>
      <View style={stil.knappar}>
        <Knapp onPress={mat} style={stil.brett}>{t("start.hero.mat")}</Knapp>
        <Knapp sort="ram" onPress={() => sattHel(!hel)} etikett={t(hel ? "start.hero.dagsljus" : "start.hero.hela")}>{t(hel ? "produkt.dagsljus" : "produkt.genomlys")}</Knapp>
      </View>
    </View>
  );
  return (
    <View>
      <View style={under && { height: hojd * 0.6, overflow: "hidden" }}>
        <Lampa
          bredd={bredd}
          hojd={hojd}
          hel={hel}
          vila={{ x: 58, y: 42 }}
          granser={{ x: [14, 82], y: [18, 47] }}
          storlek={0.38}
          fot={sockelns}
          dag={<Bild source={scener.heroDag} style={StyleSheet.absoluteFill} priority="high" onDisplay={visaAppen} accessibilityLabel={t("start.hero.alt")} />}
          rontgen={scener.heroRontgen}
          altRontgen={t("start.hero.altRontgen")}
        />
      </View>
      {/* Sockeln är blå, så orden på den har röntgenljusets färger. */}
      {under ? ord : <Ljus namn="rontgen">{ord}</Ljus>}
    </View>
  );
}

const stil = StyleSheet.create({
  full: { flex: 1 },
  fler: { paddingHorizontal: SIDA, paddingTop: 28, gap: 10 },
  huvud: { paddingHorizontal: SIDA, paddingBottom: 24, gap: 12 },
  rubrikrad: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", columnGap: 16, minHeight: 48 },
  genvag: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", columnGap: 18, flexShrink: 1 },
  tillfallen: { paddingTop: 40, paddingBottom: 8, gap: 20 },
  inledning: { paddingHorizontal: SIDA, gap: 8 },
  gora: { gap: 10 },
  rulle: { flexGrow: 0, marginHorizontal: -SIDA },
  genvagar: { paddingHorizontal: SIDA, gap: 8 },
  svar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 },
  vaxer: { flex: 1 },
  svep: { paddingBottom: 12 },
  svepord: { paddingTop: 20 },
  par: { flexDirection: "row", gap: 2 },
  pa: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: SIDA, paddingTop: 28, paddingBottom: 24, justifyContent: "space-between" },
  under: { paddingHorizontal: SIDA, paddingTop: 24, gap: 24 },
  ord: { gap: 8 },
  knappar: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  brett: { flexGrow: 1 },
});
