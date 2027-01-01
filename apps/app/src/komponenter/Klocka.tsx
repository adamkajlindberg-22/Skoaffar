import { useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { avbokaKlocka, bokaKlocka } from "@/lib/avisering";
import { kannKlart, kannVal } from "@/lib/kann";
import { t } from "@/lib/texter";
import { andraPagaende, TORKTID, usePagaende, visaTid } from "@/lib/vard";
import { Knapp } from "./Knapp";
import { Text } from "./Text";

/** Tio minuter medan krämen torkar. Räknar mot klockslaget, så den stämmer även när telefonen har varit släckt. */
export function Klocka({ nyckel, sok }: { nyckel: string; sok: string }) {
  const { slutar, bokad } = usePagaende(nyckel);
  const [nu, sattNu] = useState(Date.now);
  const kvar = slutar === null ? 0 : Math.min(TORKTID, slutar - nu);
  const gar = kvar > 0;
  const gick = useRef(false);

  useEffect(() => {
    if (!gar) return;
    const tick = () => sattNu(Date.now());
    const id = setInterval(tick, 500);
    const lyssnare = AppState.addEventListener("change", (l) => { if (l === "active") tick(); });
    return () => { clearInterval(id); lyssnare.remove(); };
  }, [gar]);

  useEffect(() => {
    if (gick.current && !gar && slutar !== null) kannKlart();
    gick.current = gar;
  }, [gar, slutar]);

  const starta = () => {
    const slut = Date.now() + TORKTID;
    kannVal();
    sattNu(Date.now());
    andraPagaende(nyckel, () => ({ slutar: slut, bokad: false }));
    bokaKlocka(slut, { titel: t("skovard.tidUte"), text: t("skovard.guide.kram.3") }, sok)
      .then((ja) => andraPagaende(nyckel, (p) => (p.slutar === slut ? { bokad: ja } : {})))
      .catch(() => {});
  };
  const stoppa = () => {
    andraPagaende(nyckel, () => ({ slutar: null, bokad: false }));
    avbokaKlocka().catch(() => {});
  };

  if (slutar === null) return <Knapp sort="ram" style={stil.vanster} onPress={starta}>{t("skovard.starta")}</Knapp>;
  if (!gar) return <Text sort="stark" accessibilityRole="alert" accessibilityLiveRegion="polite">{t("skovard.tidUte")}</Text>;
  return (
    <View>
      {/* Tiden läses upp när man går till den, inte varje sekund. */}
      <Text sort="rubrik" accessibilityRole="timer" style={stil.tid}>{t("skovard.kvar", { tid: visaTid(kvar) })}</Text>
      <Text sort="liten" farg="tyst">{t(!bokad ? "app.vard.haOppen" : process.env.EXPO_OS === "android" ? "app.vard.sagerTillAndroid" : "app.vard.sagerTill")}</Text>
      <Knapp sort="text" onPress={stoppa}>{t("skovard.stoppa")}</Knapp>
    </View>
  );
}

const stil = StyleSheet.create({
  vanster: { alignSelf: "flex-start" },
  tid: { fontVariant: ["tabular-nums"] },
});
