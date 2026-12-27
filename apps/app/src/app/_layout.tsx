import { appsnitt, farger } from "@kardua/design";
import { useFonts } from "expo-font";
import { DefaultTheme, Stack, ThemeProvider, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { lyssnaPaTryck } from "@/lib/avisering";
import { stallInBakgrund } from "@/lib/bakgrund";
import { laddaForraden } from "@/lib/forrad";
import { hamtaKorg } from "@/lib/korg";
import { kundforrad } from "@/lib/kund";
import { uppdateraMorgonen } from "@/lib/morgon";
import { uppdateraSkor } from "@/lib/skor";
import { hamtaVader } from "@/lib/vader";

export { ErrorBoundary } from "expo-router";
/* Öppnas en länk rakt in i appen ligger flikarna ändå under, så att det finns något att gå tillbaka till. */
export const unstable_settings = { anchor: "(flikar)" };

SplashScreen.preventAutoHideAsync().catch(() => {});

const tema = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: farger.kalk, card: farger.kalk, text: farger.natt, border: farger.linje, primary: farger.patio } };

/** Allt som ska vara färskt när appen tas fram. Går inget nät finns det gamla kvar. */
async function vakna() {
  const { stad } = kundforrad.las();
  await Promise.all([uppdateraSkor(), hamtaKorg(), stad ? hamtaVader(stad) : null]);
  await uppdateraMorgonen();
  await stallInBakgrund();
}

export default function Rot() {
  const router = useRouter();
  const lugnt = useReducedMotion();
  const [laddat, sattLaddat] = useState(false);
  /* I en byggd app ligger typsnitten redan i telefonen. Det här behövs för Expo Go och webbläsaren. */
  const [typsnitt, typsnittsfel] = useFonts({
    [appsnitt.hero]: require("@kardua/design/typsnitt/app/Kardua-Hero.ttf"),
    [appsnitt.rubrik]: require("@kardua/design/typsnitt/app/Kardua-Rubrik.ttf"),
    [appsnitt.brod]: require("@kardua/design/typsnitt/app/Kardua-Brod.ttf"),
    [appsnitt.knapp]: require("@kardua/design/typsnitt/app/Kardua-Knapp.ttf"),
    [appsnitt.stark]: require("@kardua/design/typsnitt/app/Kardua-Stark.ttf"),
    [appsnitt.siffraSmal]: require("@kardua/design/typsnitt/app/Kardua-SiffraSmal.ttf"),
    [appsnitt.siffraNormal]: require("@kardua/design/typsnitt/app/Kardua-SiffraNormal.ttf"),
    [appsnitt.siffraBred]: require("@kardua/design/typsnitt/app/Kardua-SiffraBred.ttf"),
  });
  const klar = laddat && (typsnitt || !!typsnittsfel);

  useEffect(() => {
    laddaForraden().then(() => {
      sattLaddat(true);
      vakna().catch(() => {});
    });
    const lyssnare = AppState.addEventListener("change", (l) => { if (l === "active") vakna().catch(() => {}); });
    return () => lyssnare.remove();
  }, []);

  /* Ändras hyllan, vädret eller valet av avisering ska morgonen räknas om. Väntar en stund så att flera ändringar blir en. */
  useEffect(() => {
    let klocka: ReturnType<typeof setTimeout>;
    return kundforrad.lyssna(() => {
      clearTimeout(klocka);
      klocka = setTimeout(() => void uppdateraMorgonen().catch(() => {}), 400);
    });
  }, []);

  useEffect(() => {
    if (!klar) return;
    SplashScreen.hideAsync().catch(() => {});
    /* navigate, så att guiden inte läggs en gång till ovanpå sig själv när klockan ringer. */
    return lyssnaPaTryck((vag) => router.navigate(vag));
  }, [klar, router]);

  if (!klar) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: farger.kalk }}>
      <SafeAreaProvider>
        <ThemeProvider value={tema}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: farger.kalk }, animation: lugnt ? "fade" : "default" }}>
            <Stack.Screen name="(flikar)" />
            {/* Lampan dras åt sidan över hela bilden. Därför går man bara tillbaka från skärmens kant här. */}
            <Stack.Screen name="sko/[handle]" options={{ fullScreenGestureEnabled: false }} />
            <Stack.Screen name="fotpass" />
            <Stack.Screen name="svep" options={{ fullScreenGestureEnabled: false }} />
            <Stack.Screen name="korg" options={{ presentation: "modal" }} />
          </Stack>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
