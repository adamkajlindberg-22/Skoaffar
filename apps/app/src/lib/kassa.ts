import { farger } from "@kardua/design";
import type { ShopifyCheckout } from "@shopify/checkout-kit-react-native";
import * as WebBrowser from "expo-web-browser";
import { kassadelen } from "./kassadel";
import { t } from "./texter";

let kassa: ShopifyCheckout | null = null;

interface Svar {
  /** Köpet är betalt. Shopifys kvitto ligger kvar på skärmen tills kunden själv stänger det. */
  kopt: () => void;
  /** Kunden har stängt kassan efter ett köp. */
  klart: () => void;
  /** Kassan gick inte att visa. */
  stangd: () => void;
  /** Frågar servern om köpet blev av. */
  betald: () => Promise<boolean>;
}

/** Öppnar Shopifys kassa inne i appen. Finns inte den inbyggda delen, som i Expo Go, öppnas samma kassa i telefonens webbläsare. */
export async function oppnaKassa(url: string, { kopt, klart, stangd, betald }: Svar): Promise<void> {
  let betalt = false, fel = false;
  const stangs = async () => {
    /* Byter kassan adress på vägen kommer inget besked om köpet hit. Då vet servern. */
    if (!betalt && (await betald())) { betalt = true; kopt(); }
    if (betalt) klart();
    else if (fel) stangd();
  };
  try {
    const kit = kassadelen();
    kassa ??= new kit.ShopifyCheckout();
    const farg = { webViewBackgroundColor: farger.kalk, headerBackgroundColor: farger.kalk, headerTitleColor: farger.natt, progressIndicatorColor: farger.patio, closeIconTintColor: farger.natt };
    /* Kassan får bara prata med sidan den visar, och skickar ingen statistik. */
    await kassa.setConfig({ title: t("app.korg.kassan"), telemetry: false, allowedMessageOrigins: [new URL(url).origin], appearance: { type: kit.CheckoutAppearanceType.storefront, colors: { ios: farg, android: farg } } });
    kassa.present(url, {
      onComplete: () => { if (!betalt) { betalt = true; kopt(); } },
      onFail: () => { fel = true; },
      onDismiss: () => void stangs(),
    });
  } catch {
    await WebBrowser.openBrowserAsync(url);
    await stangs();
  }
}
