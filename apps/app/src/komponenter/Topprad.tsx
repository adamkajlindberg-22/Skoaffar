import { useIsFocused, useNavigation, useRouter } from "expo-router";
import { useEffect, type ReactNode } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { t } from "@/lib/texter";
import { useVagTillbaka } from "@/lib/vagtillbaka";
import { Knapp } from "./Knapp";
import { SIDA } from "./Skarm";

interface Navigering {
  setOptions: (val: { gestureEnabled: boolean }) => void;
}

/** Vägen tillbaka till vänster, läget eller en handling till höger. */
export function Topprad({ children, tillbaka, stang = false }: { children?: ReactNode; tillbaka?: () => void; stang?: boolean }) {
  const router = useRouter();
  /* Öppnas sidan från en avisering eller widgeten finns inget att gå tillbaka till. */
  const ga = () => {
    if (!router.canGoBack()) return router.replace("/");
    router.back();
  };
  /* Telefonens egen bakåtgest går också ett steg i taget. Annars försvinner allt man har skrivit. */
  const navigering = useNavigation<Navigering>();
  const framme = useIsFocused();
  const flera = !!tillbaka;
  useEffect(() => navigering.setOptions({ gestureEnabled: !flera }), [navigering, flera]);
  useVagTillbaka();
  useEffect(() => {
    if (!tillbaka || !framme || process.env.EXPO_OS !== "android") return;
    const lyssnare = BackHandler.addEventListener("hardwareBackPress", () => { tillbaka(); return true; });
    return () => lyssnare.remove();
  }, [tillbaka, framme]);
  return (
    <View style={stil.rad}>
      <Knapp sort="text" onPress={tillbaka ?? ga}>{t(stang ? "gemensamt.stang" : "gemensamt.tillbaka")}</Knapp>
      {children}
    </View>
  );
}

const stil = StyleSheet.create({ rad: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 16, minHeight: 48, paddingHorizontal: SIDA } });
