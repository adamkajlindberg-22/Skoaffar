import { StyleSheet } from "react-native";
import type { Verktygsnamn } from "@/lib/verktygen";
import { t } from "@/lib/texter";
import { useLjus } from "./Ljus";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/** Vägen till ett annat verktyg: namnet, och vad man får veta där. */
export function Verktygsrad({ namn, gor }: { namn: Verktygsnamn; gor: () => void }) {
  const ljus = useLjus();
  const [titel, text] = [t(`verktyg.${namn}.namn`), t(`verktyg.${namn}.text`)];
  return (
    <Tryck ner={0.985} accessibilityRole="link" accessibilityLabel={`${titel}. ${text}`} onPress={gor} style={[stil.rad, { borderTopColor: ljus.kant }]}>
      <Text sort="stark">{titel}</Text>
      <Text farg="tyst">{text}</Text>
    </Tryck>
  );
}

const stil = StyleSheet.create({ rad: { minHeight: 56, justifyContent: "center", paddingVertical: 12, borderTopWidth: 1, gap: 2 } });
