import { farger } from "@kardua/design";
import { Stack } from "expo-router";
import { useReducedMotion } from "react-native-reanimated";

/* Öppnas Dagens skor från en avisering ligger hyllan under. */
export const unstable_settings = { anchor: "index" };

export default function Hyllan() {
  const lugnt = useReducedMotion();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: farger.skugga }, animation: lugnt ? "fade" : "default" }} />;
}
