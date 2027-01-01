import { useIsFocused, useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useEffect, type ReactNode } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { t } from "@/lib/texter";
import { Knapp } from "./Knapp";
import { SIDA } from "./Skarm";

interface Navigering {
  setOptions: (val: { gestureEnabled: boolean }) => void;
  addListener: (handelse: "beforeRemove", f: (e: { data: { action: { type: string } } }) => void) => () => void;
}

/** Vägen tillbaka till vänster, läget eller en handling till höger. */
export function Topprad({ children, tillbaka, stang = false }: { children?: ReactNode; tillbaka?: () => void; stang?: boolean }) {
  const router = useRouter();
  const { fran } = useLocalSearchParams<{ fran?: string }>();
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
  /* Vägen tillbaka är densamma med knappen, ett svep och Androids bakåtknapp. */
  useEffect(() => {
    if (fran !== "fraga" && fran !== "korg") return;
    return navigering.addListener("beforeRemove", (e) => {
      if (e.data.action.type !== "GO_BACK" && e.data.action.type !== "POP") return;
      /* Ett verktyg som öppnades från Fråga ligger i en annan flik än svaret. Korgen ligger ovanpå allt annat och stängdes när skon öppnades. */
      setTimeout(() => (fran === "fraga" ? router.navigate("/fraga") : router.push("/korg")), 0);
    });
  }, [navigering, router, fran]);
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
