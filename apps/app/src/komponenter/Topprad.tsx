import { useLocalSearchParams, useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { t } from "@/lib/texter";
import { Knapp } from "./Knapp";
import { SIDA } from "./Skarm";

/** Vägen tillbaka till vänster, läget eller en handling till höger. */
export function Topprad({ children, tillbaka, stang = false }: { children?: ReactNode; tillbaka?: () => void; stang?: boolean }) {
  const router = useRouter();
  const { fran } = useLocalSearchParams<{ fran?: string }>();
  /* Öppnas sidan från en avisering eller widgeten finns inget att gå tillbaka till. */
  const ga = () => {
    if (!router.canGoBack()) return router.replace("/");
    router.back();
    /* Ett verktyg som öppnades från Fråga ligger i en annan flik än svaret. */
    if (fran === "fraga") router.navigate("/fraga");
    /* Korgen ligger ovanpå allt annat och stängdes när skon öppnades. */
    if (fran === "korg") router.push("/korg");
  };
  return (
    <View style={stil.rad}>
      <Knapp sort="text" onPress={tillbaka ?? ga}>{t(stang ? "gemensamt.stang" : "gemensamt.tillbaka")}</Knapp>
      {children}
    </View>
  );
}

const stil = StyleSheet.create({ rad: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 16, minHeight: 48, paddingHorizontal: SIDA } });
