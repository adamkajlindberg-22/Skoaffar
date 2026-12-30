import type { ComponentType } from "react";
import { View } from "react-native";
import { uppdateraSkor, useSkolage, useSkor } from "@/lib/skor";
import { t } from "@/lib/texter";
import { Knapp } from "./Knapp";
import { SIDA, Skarm } from "./Skarm";
import { Tradning } from "./Snore";
import { Text } from "./Text";
import { Topprad } from "./Topprad";

/** Skorna har inte kommit än, eller går inte att hämta. Det står vilket, och det går att försöka igen. */
export function Ingaskor() {
  const lage = useSkolage();
  if (lage === "hamtar") return <Tradning text={t("app.skor.hamtar")} />;
  return (
    <View style={{ gap: 18, alignItems: "flex-start" }}>
      <Text accessibilityLiveRegion="polite">{t(lage === "fel" ? "app.skor.utanNat" : "app.skor.tomt")}</Text>
      <Knapp onPress={() => void uppdateraSkor()}>{t("app.skor.igen")}</Knapp>
    </View>
  );
}

/** Skärmar som inte går att visa utan skor. De öppnas först när skorna finns, och börjar då med hela butiken. */
export function medSkor<P extends object>(Inre: ComponentType<P>, flik = false) {
  return function MedSkor(egenskaper: P) {
    if (useSkor().length) return <Inre {...egenskaper} />;
    return <Skarm utanFlikar={!flik}>{!flik && <Topprad />}<View style={{ paddingHorizontal: SIDA, paddingTop: 32 }}><Ingaskor /></View></Skarm>;
  };
}
