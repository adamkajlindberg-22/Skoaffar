import { useRouter } from "expo-router";
import { View } from "react-native";
import { Knapp } from "@/komponenter/Knapp";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Text } from "@/komponenter/Text";
import { t } from "@/lib/texter";

export default function Finnsinte() {
  const router = useRouter();
  return (
    <Skarm utanFlikar>
      <View style={{ paddingHorizontal: SIDA, gap: 24, paddingTop: 40 }}>
        <Text sort="rubrik">{t("app.sidan.finnsInte")}</Text>
        <Knapp onPress={() => router.replace("/")}>{t("app.sidan.hem")}</Knapp>
      </View>
    </Skarm>
  );
}
