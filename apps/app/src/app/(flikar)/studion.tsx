import { blanda, type Sko } from "@kardua/shopify";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Knapp } from "@/komponenter/Knapp";
import { Kryss } from "@/komponenter/Kryss";
import { useLjus } from "@/komponenter/Ljus";
import { Sedan } from "@/komponenter/Sedan";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Skovaljare } from "@/komponenter/Skovaljare";
import { Tradning } from "@/komponenter/Snore";
import { friSko, Stall } from "@/komponenter/Stall";
import { Text } from "@/komponenter/Text";
import { Val } from "@/komponenter/Val";
import { scener } from "@/lib/bilder";
import { taFoto, valjFoto, type Valtfoto } from "@/lib/foto";
import { skapaFotoval } from "@/lib/fotoval";
import { kannKlart } from "@/lib/kann";
import { adress } from "@/lib/server";
import { useSkor } from "@/lib/skor";
import { hamtaStatus, provaIStudion, type Studiofel } from "@/lib/studion";
import { t } from "@/lib/texter";
import { medSkor } from "@/komponenter/Butiken";

/** Två sätt: ställa dit skon själv, som alltid går, och få den på fötterna med AI, som kräver en server som är igång. */
export default medSkor(Studion, true);
function Studion() {
  const router = useRouter();
  const skor = useSkor();
  const { sko: vald } = useLocalSearchParams<{ sko?: string }>();
  /* Tills servern svarat antas Studion vara öppen. Är nätet borta säger felet det när man provar. */
  const [status, sattStatus] = useState({ oppen: true, kvar: null as number | null });
  const [lage, sattLage] = useState<"stall" | "prova">("stall");
  useEffect(() => {
    if (adress) hamtaStatus().then(sattStatus, () => {});
  }, []);
  const valj = (handle: string) => router.setParams({ sko: handle });
  const oppen = !!adress && status.oppen;
  const fria = blanda(skor.filter(friSko));
  const val = oppen && fria.length > 0 && (
    <Val etikett={t("studion.lage")} val={[["stall", t("studion.lagen.stall")], ["prova", t("studion.lagen.prova")]]} valda={[lage]} valj={sattLage} />
  );
  if (fria.length && !(oppen && lage === "prova")) return <Stall skor={fria} vald={vald} valj={valj}>{val}</Stall>;
  if (oppen) return <Oppen kvar={status.kvar} sattKvar={(kvar) => sattStatus({ oppen: true, kvar })} vald={vald} valj={valj}>{val}</Oppen>;
  return <Stangd />;
}

/** Varken server eller friställda skor. Då säger sidan det rakt ut. */
function Stangd() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  return (
    <Skarm>
      <View style={stil.del}><Text sort="rubrik">{t("app.studion.stangd")}</Text></View>
      <Bild source={scener.studio} style={{ width, height: width * 0.86, marginVertical: 20 }} accessible={false} />
      <View style={stil.del}>
        <Text>{t("app.studion.stangdText")}</Text>
        <Text>{t("app.studion.under")}</Text>
        <Knapp onPress={() => router.navigate("/rontgen")}>{t("app.studion.tillRontgen")}</Knapp>
      </View>
    </Skarm>
  );
}

interface Props { kvar: number | null; sattKvar: (kvar: number) => void; vald: string | undefined; valj: (handle: string) => void; children: ReactNode }

function Oppen({ kvar, sattKvar, vald, valj, children }: Props) {
  const skor = useSkor();
  const ljus = useLjus();
  const { width } = useWindowDimensions();
  const [foto, sattFoto] = useState<Valtfoto | null>(null);
  const [samtycke, sattSamtycke] = useState(false);
  const [jobbar, sattJobbar] = useState(false);
  const [fotoval] = useState(skapaFotoval);
  const pagar = useRef(false);
  const [svar, sattSvar] = useState<{ bild: string; sko: Sko } | null>(null);
  const [fel, sattFel] = useState<Studiofel | "kamera" | "samtycke" | null>(null);
  const sko = skor.find((s) => s.handle === vald) ?? skor[0]!;

  const ta = async (hur: () => Promise<Valtfoto | null | "nekad">) => {
    const nytt = await fotoval.valj(hur).catch(() => "trasig" as const);
    if (nytt === "nekad") return sattFel("kamera");
    if (nytt === "trasig") return sattFel("bild");
    if (nytt) { sattFoto(nytt); sattSvar(null); sattFel(null); sattSamtycke(false); }
  };
  const prova = async () => {
    /* Två snabba tryck får inte bli två bilder. */
    if (pagar.current) return;
    pagar.current = true;
    const fotot = await fotoval.invanta(foto);
    /* Ett nytt foto kan visa någon annan. Då behövs ett nytt ja. */
    if (!fotot || !samtycke || fotot !== foto) { pagar.current = false; if (fotot) sattFel("samtycke"); return; }
    sattJobbar(true);
    sattFel(null);
    const s = await provaIStudion(fotot, sko.handle);
    pagar.current = false;
    sattJobbar(false);
    if (s.ok) { sattSvar({ bild: s.bild, sko }); if (s.kvar !== null) sattKvar(s.kvar); kannKlart(); } else { sattFel(s.fel); if (s.fel === "prova" || s.fel === "manad") sattKvar(0); }
  };

  return (
    <Skarm>
      <View style={stil.del}>
        <Text sort="rubrik">{t("app.studion.rubrik")}</Text>
        {children}
        {!foto && <Text>{t("app.studion.ingress")}</Text>}
      </View>
      <Bild
        source={svar ? svar.bild : foto ? foto.uri : scener.studio}
        style={{ width, height: width * (foto ? Math.min(1.35, Math.max(0.7, foto.hojd / foto.bredd)) : 1.1), marginTop: 20, backgroundColor: ljus.yta }}
        contentFit={foto ? "contain" : "cover"}
        accessible={!!foto}
        accessibilityLabel={svar ? t("app.studion.resultat", { sko: svar.sko.namn }) : t("app.studion.ditt")}
      />
      {/* Ligger direkt under bilden, så att ingen missar vad den är och inte är. */}
      {svar && <View style={[stil.ai, { backgroundColor: ljus.yta }]}><Text sort="stark">{t("app.studion.ai", { sko: svar.sko.namn })}</Text></View>}

      {foto && <Skovaljare skor={blanda(skor)} vald={sko.handle} valj={valj} av={jobbar} />}

      <View style={[stil.del, { paddingTop: foto ? 8 : 24 }]}>
        {fel && <Text farg="fel" accessibilityRole="alert">{fel === "kamera" ? t("app.studion.nekad") : fel === "prova" ? t("app.studion.provatKlart") : t(`studion.fel.${fel}`)}</Text>}
        {jobbar ? <Tradning text={t("app.studion.jobbar", { sko: sko.namn })} /> : foto ? (
          <>
            {!svar && <Kryss ikryssad={samtycke} satt={(v) => { sattSamtycke(v); sattFel(null); }}>{t("studion.samtycke")}</Kryss>}
            {svar?.sko.handle !== sko.handle && <Knapp onPress={prova}>{t("app.studion.gor", { sko: sko.namn })}</Knapp>}
            <Knapp sort="text" onPress={() => void ta(valjFoto)}>{t("app.studion.bytFoto")}</Knapp>
          </>
        ) : (
          <View style={stil.knappar}>
            <Knapp style={stil.vaxer} onPress={() => void ta(valjFoto)}>{t("app.studion.valjFoto")}</Knapp>
            <Knapp style={stil.vaxer} sort="ram" onPress={() => void ta(taFoto)}>{t("app.studion.taFoto")}</Knapp>
          </View>
        )}
        <Text sort="liten" farg="tyst">{t("studion.integritet")}{kvar !== null && fel !== "delat" && fel !== "tak" ? ` ${t("studion.kvar", { antal: kvar })}` : ""}</Text>
        {sko.exempel && foto && <Text sort="liten" farg="tyst">{t("gemensamt.exempel")}</Text>}
      </View>
      <Sedan fran="studion" utanFoto />
    </Skarm>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 16 },
  ai: { paddingHorizontal: SIDA, paddingVertical: 14 },
  knappar: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  vaxer: { flexGrow: 1 },
});
