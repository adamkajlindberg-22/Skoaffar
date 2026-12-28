import { useEffect, useRef, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import type { Valtfoto } from "@/lib/foto";
import { lasFarg, type Lastfarg } from "@/lib/plaggfarg";
import { t } from "@/lib/texter";
import { Bild } from "./Bild";
import { Knapp } from "./Knapp";
import { SIDA, Skarm } from "./Skarm";
import { Text } from "./Text";
import { Topprad } from "./Topprad";
import { punkten, Tryck } from "./Tryck";
import { Tyg } from "./Tyg";

const RING = 44;

/** Kundens foto av plagget. Ett tryck läser färgen där fingret är. Fotot lämnar aldrig telefonen. */
export function Plaggfoto({ foto, klar, stang, byt, fel }: { foto: Valtfoto; klar: (l: Lastfarg) => void; stang: () => void; byt: () => void; fel: string | null }) {
  const { width, height } = useWindowDimensions();
  const [punkt, sattPunkt] = useState({ x: 0.5, y: 0.5 });
  const [last, sattLast] = useState<Lastfarg | null>(null);
  const [trasig, sattTrasig] = useState(false);
  const senast = useRef(0);
  const b = Math.min(width, (height * 0.52 * foto.bredd) / foto.hojd);
  const h = (b * foto.hojd) / foto.bredd;
  /* Trycker man fort flera gånger gäller det sista. */
  const las = (x: number, y: number) => {
    const nr = ++senast.current;
    lasFarg(foto, x, y).then((l) => { if (nr === senast.current) { sattLast(l); sattTrasig(false); } }, () => { if (nr === senast.current) sattTrasig(true); });
  };
  /* Mitt i fotot är oftast plagget. Skärmen börjar om för varje nytt foto. */
  useEffect(() => { las(0.5, 0.5); return () => { senast.current = -1; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Skarm utanFlikar>
      <Topprad tillbaka={stang} />
      <View style={stil.del}><Text sort="rubrik">{t("matcha.foto.rubrik")}</Text><Text>{t("app.matcha.lamnar")}</Text></View>
      <Tryck
        ner={1}
        accessibilityRole="image"
        accessibilityLabel={t("app.matcha.fotot")}
        onPress={(e) => { const { x, y } = punkten(e); const p = { x: Math.min(1, Math.max(0, x / b)), y: Math.min(1, Math.max(0, y / h)) }; sattPunkt(p); las(p.x, p.y); }}
        style={{ width: b, height: h, alignSelf: "center", marginVertical: 18 }}
      >
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Bild source={{ uri: foto.uri }} contentFit="fill" style={StyleSheet.absoluteFill} accessible={false} />
          <View style={[stil.ring, { left: punkt.x * b - RING / 2, top: punkt.y * h - RING / 2, backgroundColor: last?.ton ?? "transparent" }]} />
        </View>
      </Tryck>
      <View style={stil.del}>
        {last && (
          <View style={stil.last}>
            <Tyg ton={last.ton} bredd={84} />
            <Text sort="stark" style={stil.vaxer} accessibilityLiveRegion="polite">{t("matcha.foto.last", { plagg: t(`matcha.plagg.${last.plagg}`).toLowerCase() })}</Text>
          </View>
        )}
        {(trasig || fel) && <Text farg="fel" accessibilityRole="alert">{fel ?? t("studion.stall.fotofel")}</Text>}
        <Knapp av={!last} onPress={() => last && klar(last)}>{t("matcha.foto.anvand")}</Knapp>
        <Knapp sort="ram" onPress={byt}>{t("matcha.foto.annat")}</Knapp>
        <Text sort="liten" farg="tyst">{t("matcha.foto.ljus")}</Text>
      </View>
    </Skarm>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 14 },
  ring: { position: "absolute", width: RING, height: RING, borderRadius: RING / 2, borderWidth: 4, borderColor: "#fff", boxShadow: "0 0 0 1px rgba(0, 0, 0, .45)" },
  last: { flexDirection: "row", alignItems: "center", gap: 14 },
  vaxer: { flex: 1 },
});
