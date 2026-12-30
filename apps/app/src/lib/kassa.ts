import { farger } from "@kardua/design";
import type { ShopifyCheckout } from "@shopify/checkout-kit-react-native";
import * as WebBrowser from "expo-web-browser";

let kassa: ShopifyCheckout | null = null;

/** Öppnar Shopifys kassa inne i appen. Finns inte den inbyggda delen, som i Expo Go, öppnas samma kassa i telefonens webbläsare. */
export async function oppnaKassa(url: string, klart: () => void, betald: () => Promise<boolean>): Promise<void> {
  if (!url.startsWith("https://")) return;
  try {
    const kit = require("@shopify/checkout-kit-react-native") as typeof import("@shopify/checkout-kit-react-native");
    kassa ??= new kit.ShopifyCheckout();
    const farg = { webViewBackgroundColor: farger.kalk, headerBackgroundColor: farger.kalk, headerTitleColor: farger.natt, progressIndicatorColor: farger.patio, closeIconTintColor: farger.natt };
    /* Kassan får bara prata med sidan den visar, och skickar ingen statistik. */
    await kassa.setConfig({ telemetry: false, allowedMessageOrigins: [new URL(url).origin], appearance: { type: kit.CheckoutAppearanceType.storefront, colors: { ios: farg, android: farg } } });
    kassa.present(url, { onComplete: klart });
  } catch {
    await WebBrowser.openBrowserAsync(url);
    /* Webbläsaren säger inte om köpet blev av. Det vet servern. */
    if (await betald()) klart();
  }
}
