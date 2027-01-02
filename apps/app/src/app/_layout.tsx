import { appsnitt, farger } from "@kardua/design";
import { reloadAppAsync } from "expo";
import { useFonts } from "expo-font";
import { useLocales } from "expo-localization";
import { DefaultTheme, Stack, ThemeProvider, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { lyssnaPaTryck } from "@/lib/avisering";
import { laddaForraden } from "@/lib/forrad";
import { visaSparadKorg } from "@/lib/korg";
import { kundforrad } from "@/lib/kund";
import { uppdateraMorgonen } from "@/lib/morgon";
import { visaAppen } from "@/lib/start";
import { sprak, valjSprak } from "@/lib/texter";
import { rorMorgonen, vakna } from "@/lib/vakna";
import { hamtaForstaSkorna } from "@/lib/skor";

export { Felsida as ErrorBoundary } from "@/komponenter/Felsida";
/* Öppnas en länk rakt in i appen ligger flikarna ändå under, så att det finns något att gå tillbaka till. */
export const unstable_settings = { anchor: "(flikar)" };

const tema = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: farger.kalk, card: farger.kalk, text: farger.natt, border: farger.linje, primary: farger.patio } };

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
    [appsnitt.hylla]: require("@kardua/design/typsnitt/app/Kardua-Hylla.ttf"),
    [appsnitt.siffraSmal]: require("@kardua/design/typsnitt/app/Kardua-SiffraSmal.ttf"),
    [appsnitt.siffraNormal]: require("@kardua/design/typsnitt/app/Kardua-SiffraNormal.ttf"),
    [appsnitt.siffraBred]: require("@kardua/design/typsnitt/app/Kardua-SiffraBred.ttf"),
  });
  const klar = laddat && (typsnitt || !!typsnittsfel);

  /* iPhone startar om appen när språket byts. Det gör inte Android. */
  const valt = valjSprak(useLocales().map((l) => l.languageCode));
  useEffect(() => {
    if (process.env.EXPO_OS === "android" && valt !== sprak) void reloadAppAsync("Nytt språk").catch(() => {});
  }, [valt]);

  useEffect(() => {
    void laddaForraden().then(() => { visaSparadKorg(); hamtaForstaSkorna(); sattLaddat(true); });
  }, []);

  /* Ändras hyllan, vädret eller valet av avisering ska morgonen räknas om. Väntar en stund så att flera ändringar blir en. */
  useEffect(() => {
    if (!laddat) return;
    let klocka: ReturnType<typeof setTimeout>;
    let forut = kundforrad.las();
    return kundforrad.lyssna(() => {
      const nu = kundforrad.las();
      const ror = rorMorgonen(forut, nu);
      forut = nu;
      if (!ror) return;
      clearTimeout(klocka);
      klocka = setTimeout(() => void uppdateraMorgonen().catch(() => {}), 400);
    });
  }, [laddat]);

  useEffect(() => {
    if (!klar) return;
    /* Skärmen säger till själv när bilden är ritad. Det här är för sidor utan bild, och om bilden dröjer. */
    const startbild = setTimeout(visaAppen, 350);
    return () => clearTimeout(startbild);
  }, [klar]);

  /* Nätet, widgeten och aviseringarna får vänta tills första skärmen står still. */
  useEffect(() => {
    if (!klar) return;
    const hamta = () => void vakna().catch(() => {});
    const klocka = setTimeout(hamta, 900);
    const lyssnare = AppState.addEventListener("change", (l) => { if (l === "active") hamta(); });
    return () => { clearTimeout(klocka); lyssnare.remove(); };
  }, [klar]);

  useEffect(() => {
    if (!klar) return;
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
