import { ovanform } from "@kardua/design";
import { bytStorlek, domProvrundan, langstaFoten, motsager, oppetKop, provfragor, provskal, provstalle, utrymme, type Provdom, type Provsvar } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Kannbild } from "@/komponenter/Kannbild";
import { Knapp } from "@/komponenter/Knapp";
import { Oppetkop } from "@/komponenter/Oppetkop";
import { Ljus, useLjus } from "@/komponenter/Ljus";
import { Sedan } from "@/komponenter/Sedan";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Val } from "@/komponenter/Val";
import { scener } from "@/lib/bilder";
import { kannKlart, kannVal } from "@/lib/kann";
import { idag } from "@/lib/datum";
import { andraHyllsko, framme, useFotpass, useHylla, type Hyllsko } from "@/lib/kund";
import { doma, exempelfot, snorad } from "@/lib/passa";
import { useSkor } from "@/lib/skor";
import { skrivTal, t } from "@/lib/texter";

const ordning = ["tarna", "bredden", "vristen", "halen"] as const;
const forst = ["kvall", "strumpor", "golv", "bada"] as const;
const ANNAT = "annat";

/** Provrundan. Skorna har kommit: fyra frågor på golvet hemma, och sedan ett tydligt råd. */
export default function Prova() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { width } = useWindowDimensions();
  const hylla = useHylla();
  const butiken = useSkor();
  const pass = useFotpass();
  const rulle = useRef<ScrollViewInstance>(null);
  const [val, valj] = useState<string>(id ?? hylla.find((s) => s.paVag)?.id ?? hylla.find((s) => !s.svar)?.id ?? ANNAT);
  const [ja, sattJa] = useState(true);
  const [steg, sattSteg] = useState(0);
  const [svar, sattSvar] = useState<Partial<Provsvar>>({});

  const sko = hylla.find((s) => s.id === val) ?? null;
  const vara = butiken.find((s) => s.handle === sko?.handle);
  const snoren = vara ? snorad(vara) : ja;
  const typ = vara?.typ ?? (snoren ? "sneaker" : "ballerina");
  const [min, max] = utrymme[typ];
  const inre = vara?.storlekar.find((s) => s.eu === sko?.eu)?.matt?.inreLangd ?? 280;
  const fraga = ordning[steg - 1];
  const dom = steg > ordning.length ? domProvrundan(svar as Provsvar, snoren) : null;

  /* Varje fråga börjar överst, med skon i bild. */
  const ga = (n: number) => { sattSteg(n); rulle.current?.scrollTo({ y: 0, animated: false }); };
  const svara = (s: string) => {
    const alla = { ...svar, [fraga!]: s } as Provsvar;
    sattSvar(alla);
    if (steg < ordning.length) kannVal();
    else {
      kannKlart();
      if (sko) andraHyllsko(sko.id, (s) => ({ svar: domProvrundan(alla, snoren).svar, ...(s.paVag && framme()) }));
    }
    ga(steg + 1);
  };
  const utan = fraga === "vristen" && !snoren;

  return (
    <Skarm ref={rulle}>
      <Topprad tillbaka={steg > 0 ? () => ga(steg - 1) : undefined} />
      {steg === 0 ? <Bild source={scener.provrunda} style={{ width, height: width * 0.8 }} accessible={false} /> : (
        <Ljus namn="rontgen"><Scen><Kannbild var={fraga ?? (dom && provstalle(dom))} fot={langstaFoten(pass?.par ?? exempelfot).fot.langd} sko={inre} form={ovanform(typ, vara?.material.ovandel)} storlek={sko?.eu ?? 42} langd={width - 24} /></Scen></Ljus>
      )}
      <View style={stil.del} accessibilityLiveRegion="polite">
        {steg === 0 && (
          <>
            <Text sort="rubrik">{t("provrundan.rubrik")}</Text>
            <Text sort="ingress">{t("provrundan.ingress")}</Text>
            <View>{forst.map((n, i) => <Rad key={n} nr={i + 1}>{t(`provrundan.forst.${n}`)}</Rad>)}</View>
            {hylla.length > 0 && (
              <View style={stil.grupp}>
                <Text sort="stark">{t("provrundan.vilka")}</Text>
                <Val etikett={t("provrundan.vilka")} val={[...hylla.map((s) => [s.id, s.namn] as const), [ANNAT, t("provrundan.annat")] as const]} valda={[sko ? sko.id : ANNAT]} valj={valj} />
              </View>
            )}
            {!vara && (
              <View style={stil.grupp}>
                <Text sort="stark">{t("provrundan.snoren")}</Text>
                <Val etikett={t("provrundan.snoren")} val={[["ja", t("gemensamt.ja")], ["nej", t("gemensamt.nej")]]} valda={[ja ? "ja" : "nej"]} valj={(v) => sattJa(v === "ja")} />
              </View>
            )}
            <Knapp onPress={() => ga(1)}>{t("provrundan.borja")}</Knapp>
          </>
        )}
        {fraga && (
          <>
            <Text farg="tyst">{t("provrundan.fraga", { nr: steg })}</Text>
            <Text sort="rubrik">{t(utan ? "provrundan.vristen.utan" : `provrundan.${fraga}.rubrik`)}</Text>
            <Text sort="ingress">{t(utan ? "provrundan.vristen.utanHjalp" : `provrundan.${fraga}.hjalp`, { min, max })}</Text>
            <View style={{ gap: 10 }}>{provfragor[fraga].map((s) => <Knapp key={s} sort="ram" onPress={() => svara(s)}>{t(`provrundan.${fraga}.${s}` as "provrundan.tarna.lagom")}</Knapp>)}</View>
          </>
        )}
        {dom && <Domen dom={dom} svar={svar as Provsvar} sko={sko} vara={vara} />}
        {dom && <Knapp sort="text" onPress={() => { sattSvar({}); ga(0); }}>{t("provrundan.omigen")}</Knapp>}
      </View>
      {!fraga && <Sedan fran="provrundan" />}
    </Skarm>
  );
}

function Domen({ dom, svar, sko, vara }: { dom: Provdom; svar: Provsvar; sko: Hyllsko | null; vara?: Sko }) {
  const router = useRouter();
  const pass = useFotpass();
  const { rad, snora } = dom;
  const byter = rad === "storre" || rad === "mindre";
  const nu = vara?.storlekar.find((s) => s.eu === sko?.eu);
  const byte = byter && vara && nu ? bytStorlek(vara.storlekar, nu.eu, rad, vara.typ, pass?.par ?? null) : null;
  const ny = byte && skrivTal(byte.storlek.eu);
  const lager = String(byte?.storlek.iLager);
  /* Känslan i foten och måttet i fotpasset säger olika. Då är måttet oftast fel, och att mäta om blir det första rådet. */
  const enligt = byter && pass && vara && nu?.matt ? doma(vara, nu, pass.par).langd : null;
  const krock = enligt !== null && motsager(rad, enligt);
  return (
    <>
      <Text sort="rubrik">{ny ? t("provrundan.dom.byt", { storlek: ny }) : t(`provrundan.dom.${rad}`)}</Text>
      <Text sort="ingress">{t(`provrundan.varfor.${provskal(dom, svar)}`)}</Text>
      {byte && ny && (
        <Text>
          {byte.mm === null ? t("provrundan.lager", { ny, lager }) : t(byte.mm < 0 ? "provrundan.kortare" : "provrundan.langre", { ny, mm: Math.abs(byte.mm), nu: skrivTal(nu!.eu), lager })}
          {byte.luft !== null && byte.luft >= 0 && !krock ? ` ${t("provrundan.blir", { mm: byte.luft })}` : ""}
        </Text>
      )}
      {byter && vara && nu && !byte && <Text>{t("provrundan.finnsInte", { eu: skrivTal(nu.eu) })}</Text>}
      {krock && <><Text>{t("provrundan.krock", { dom: t(`passning.${enligt}`, { storlek: skrivTal(nu!.eu) }) })}</Text><Knapp lank onPress={() => router.push("/fotpass")}>{t("provrundan.matOm")}</Knapp></>}
      {rad === "behall" && <Knapp onPress={() => router.dismissTo("/hyllan")}>{t("provrundan.tillHyllan")}</Knapp>}
      {rad === "snora" && <Knapp onPress={() => router.push({ pathname: "/hyllan/snorning", params: { var: snora! } })}>{t("provrundan.visaSnorning")}</Knapp>}
      {byte?.storlek.iLager && vara && <Knapp sort={krock ? "ram" : "huvud"} onPress={() => router.push({ pathname: "/sko/[handle]", params: { handle: vara.handle, storlek: String(byte.storlek.eu) } })}>{t("provrundan.tillStorleken", { ny: ny! })}</Knapp>}
      {rad !== "behall" && (sko && oppetKop(sko, idag()) ? <Oppetkop sko={sko} /> : <Text farg="tyst">{t(vara ? "provrundan.dagar" : "provrundan.annanButik")}</Text>)}
      {rad === "behall" && svar.halen === "sitter" && svar.tarna === "lagom" && <Text farg="tyst">{t("provrundan.gaIn")}</Text>}
      {sko && <Text sort="liten" farg="tyst">{t("provrundan.sparat", { svar: t(`hyllan.svar.${dom.svar}`).toLowerCase() })}</Text>}
    </>
  );
}

const Scen = ({ children }: { children: React.ReactNode }) => <View style={[stil.scen, { backgroundColor: useLjus().botten }]}>{children}</View>;

function Rad({ nr, children }: { nr: number; children: string }) {
  const ljus = useLjus();
  return <View style={[stil.rad, { borderBottomColor: ljus.kant }]}><Text sort="stark" style={stil.nr}>{String(nr)}</Text><Text style={stil.vaxer}>{children}</Text></View>;
}

const stil = StyleSheet.create({
  scen: { paddingVertical: 28, paddingHorizontal: 12 },
  del: { paddingHorizontal: SIDA, paddingTop: 24, gap: 18 },
  grupp: { gap: 10 },
  rad: { flexDirection: "row", gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  nr: { width: 20 },
  vaxer: { flex: 1 },
});
