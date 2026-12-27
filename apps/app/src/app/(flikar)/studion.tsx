import type { Sko } from "@kardua/shopify";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Knapp } from "@/komponenter/Knapp";
import { Kryss } from "@/komponenter/Kryss";
import { useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Tradning } from "@/komponenter/Snore";
import { Text } from "@/komponenter/Text";
import { Tryck } from "@/komponenter/Tryck";
import { bild, scener } from "@/lib/bilder";
import { taFoto, valjFoto, type Valtfoto } from "@/lib/foto";
import { kannKlart, kannVal } from "@/lib/kann";
import { adress } from "@/lib/server";
import { useSkor } from "@/lib/skor";
import { hamtaStatus, provaIStudion, type Studiofel } from "@/lib/studion";
import { t } from "@/lib/texter";

export default function Studion() {
  /* Tills servern svarat antas Studion vara öppen. Är nätet borta säger felet det när man provar. */
  const [status, sattStatus] = useState({ oppen: true, kvar: null as number | null });
  useEffect(() => {
    if (adress) hamtaStatus().then(sattStatus, () => {});
  }, []);
  return adress && status.oppen ? <Oppen kvar={status.kvar} sattKvar={(kvar) => sattStatus({ oppen: true, kvar })} /> : <Stangd />;
}

/** Utan server finns ingen studio. Då säger sidan det rakt ut. */
function Stangd() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  return (
    <Skarm>
      <View style={stil.del}><Text sort="rubrik">{t("app.studion.stangd")}</Text></View>
      <Image source={scener.studio} style={{ width, height: width * 0.86, marginVertical: 20 }} contentFit="cover" accessible={false} />
      <View style={stil.del}>
        <Text>{t("app.studion.stangdText")}</Text>
        <Text>{t("app.studion.under")}</Text>
        <Knapp onPress={() => router.navigate("/rontgen")}>{t("app.studion.tillRontgen")}</Knapp>
      </View>
    </Skarm>
  );
}

function Oppen({ kvar, sattKvar }: { kvar: number | null; sattKvar: (kvar: number) => void }) {
  const skor = useSkor();
  const ljus = useLjus();
  const { width } = useWindowDimensions();
  const [foto, sattFoto] = useState<Valtfoto | null>(null);
  const [handle, valj] = useState<string | null>(null);
  const [samtycke, sattSamtycke] = useState(false);
  const [jobbar, sattJobbar] = useState(false);
  const [svar, sattSvar] = useState<{ bild: string; sko: Sko } | null>(null);
  const [fel, sattFel] = useState<Studiofel | "kamera" | "samtycke" | null>(null);
  const sko = skor.find((s) => s.handle === handle) ?? skor[0]!;

  const ta = async (hur: () => Promise<Valtfoto | null | "nekad">) => {
    const nytt = await hur().catch(() => "trasig" as const);
    if (nytt === "nekad") return sattFel("kamera");
    if (nytt === "trasig") return sattFel("bild");
    if (nytt) { sattFoto(nytt); sattSvar(null); sattFel(null); sattSamtycke(false); }
  };
  const prova = async () => {
    if (!foto) return;
    if (!samtycke) return sattFel("samtycke");
    sattJobbar(true);
    sattFel(null);
    const s = await provaIStudion(foto, sko.handle);
    sattJobbar(false);
    if (s.ok) { sattSvar({ bild: s.bild, sko }); if (s.kvar !== null) sattKvar(s.kvar); kannKlart(); } else sattFel(s.fel);
  };

  return (
    <Skarm>
      <View style={stil.del}>
        <Text sort="rubrik">{t("app.studion.rubrik")}</Text>
        {!foto && <Text>{t("app.studion.ingress")}</Text>}
      </View>
      <Image
        source={svar ? svar.bild : foto ? foto.uri : scener.studio}
        style={{ width, height: width * (foto ? Math.min(1.35, Math.max(0.7, foto.hojd / foto.bredd)) : 1.1), marginTop: 20, backgroundColor: ljus.yta }}
        contentFit={foto ? "contain" : "cover"}
        accessible={!!foto}
        accessibilityLabel={svar ? t("app.studion.resultat", { sko: svar.sko.namn }) : t("app.studion.ditt")}
      />
      {/* Ligger direkt under bilden, så att ingen missar vad den är och inte är. */}
      {svar && <View style={[stil.ai, { backgroundColor: ljus.yta }]}><Text sort="stark">{t("app.studion.ai", { sko: svar.sko.namn })}</Text></View>}

      {foto && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={stil.val} accessibilityRole="radiogroup" accessibilityLabel={t("app.studion.vilkenSko")}>
          {skor.map((s) => {
            const vald = s.handle === sko.handle;
            return (
              <Tryck key={s.handle} disabled={jobbar} accessibilityRole="radio" accessibilityState={{ checked: vald, disabled: jobbar }} aria-checked={vald} accessibilityLabel={s.namn} onPress={() => { if (!vald) kannVal(); valj(s.handle); }} style={[stil.sko, { borderColor: vald ? ljus.lank : "transparent" }]}>
                <Image source={bild(s.bilder.kort)} style={stil.tumme} contentFit="cover" accessible={false} />
                <Text sort={vald ? "knapp" : "liten"} numberOfLines={1}>{s.namn}</Text>
              </Tryck>
            );
          })}
        </ScrollView>
      )}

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
        <Text sort="liten" farg="tyst">{t("studion.integritet")}{kvar !== null ? ` ${t("studion.kvar", { antal: kvar })}` : ""}</Text>
        {sko.exempel && foto && <Text sort="liten" farg="tyst">{t("gemensamt.exempel")}</Text>}
      </View>
    </Skarm>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 16 },
  ai: { paddingHorizontal: SIDA, paddingVertical: 14 },
  val: { paddingHorizontal: SIDA - 3, paddingVertical: 14, gap: 6 },
  sko: { borderWidth: 3, padding: 3, gap: 4, width: 92 },
  tumme: { width: 80, height: 80 },
  knappar: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  vaxer: { flexGrow: 1 },
});
