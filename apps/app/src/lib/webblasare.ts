import * as WebBrowser from "expo-web-browser";
import { AppState, Linking } from "react-native";

let lyssnar: { remove: () => void } | null = null;
/** När en ny kassa öppnas ska den gamla inte längre kunna säga att köpet är klart. */
export const slutaLyssna = () => { lyssnar?.remove(); lyssnar = null; };

/**
 * Öppnar sidan i telefonens webbläsare och säger till varje gång kunden är tillbaka, tills svaret är att det är klart.
 * På iPhone öppnas Safari själv. Ett blad inne i appen visas inte alls om ett annat blad är på väg ner, och ingen får veta det.
 * På Android öppnas webbläsaren ovanpå appen, och svaret kommer när den har öppnats, inte när den stängs. Därför är det appen som märker att kunden är tillbaka.
 */
export async function oppnaIWebben(url: string, tillbaka: () => Promise<boolean>): Promise<void> {
  slutaLyssna();
  let borta = false, fragar = false;
  const min = (lyssnar = AppState.addEventListener("change", (lage) => {
    if (lage === "background") borta = true;
    if (lage !== "active" || !borta || fragar) return;
    fragar = true;
    void tillbaka().catch(() => false).then((klart) => {
      fragar = false;
      if (klart) min.remove();
    });
  }));
  try { await (process.env.EXPO_OS === "ios" ? Linking.openURL(url) : WebBrowser.openBrowserAsync(url)); } catch (e) { min.remove(); throw e; }
}
