import { farger } from "@kardua/design";
import type { ErrorBoundaryProps } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { visaAppen } from "@/lib/start";
import { t } from "@/lib/texter";
import { Knapp } from "./Knapp";
import { Text } from "./Text";

/** När något går sönder. Använder inget av det som kan ha gått sönder: varken routern, förrådet eller skärmens kanter. */
export function Felsida({ retry }: ErrorBoundaryProps) {
  useEffect(visaAppen, []);
  return (
    <View style={stil.sida}>
      <Text sort="rubrik" accessibilityLiveRegion="assertive">{t("gemensamt.trassel")}</Text>
      <Text>{t("gemensamt.trasselText")}</Text>
      <Knapp onPress={() => void retry()}>{t("gemensamt.forsokIgen")}</Knapp>
    </View>
  );
}

const stil = StyleSheet.create({ sida: { flex: 1, justifyContent: "center", paddingHorizontal: 20, gap: 20, backgroundColor: farger.kalk } });
