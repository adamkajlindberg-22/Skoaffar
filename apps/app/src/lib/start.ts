import * as SplashScreen from "expo-splash-screen";

SplashScreen.preventAutoHideAsync().catch(() => {});

let synlig = false;
/** Tar bort startbilden. Den första skärmen kallar när dess bild har ritats, så att ingen ser en tom yta först. */
export function visaAppen(): void {
  if (synlig) return;
  synlig = true;
  SplashScreen.hideAsync().catch(() => {});
}
