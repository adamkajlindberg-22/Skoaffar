import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { t } from "@/lib/texter";
import { Knapp } from "./Knapp";
import { SIDA, Skarm } from "./Skarm";
import { Text } from "./Text";
import { Topprad } from "./Topprad";

/** Skon är borttagen, men en gammal länk eller avisering leder hit. */
export function Saknas() {
  const router = useRouter();
  return (
    <Skarm>
      <Topprad />
      <View style={stil.del}>
        <Text sort="rubrik">{t("app.hyllan.finnsInte")}</Text>
        <Knapp onPress={() => router.dismissTo("/hyllan")}>{t("dagens.tillHyllan")}</Knapp>
      </View>
    </Skarm>
  );
}

const stil = StyleSheet.create({ del: { paddingHorizontal: SIDA, gap: 24 } });
