import { farger } from "@kardua/design";
import type { ShopifyCheckout } from "@shopify/checkout-kit-react-native";
import { kassadelen } from "./kassadel";
import { t } from "./texter";
import { oppnaIWebben, slutaLyssna } from "./webblasare";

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
  slutaLyssna();
  let betalt = false, fel = false;
  /** Svarar om köpet är klart. */
  const stangs = async (): Promise<boolean> => {
    /* Byter kassan adress på vägen kommer inget besked om köpet hit. Då vet servern. */
    if (!betalt && (await betald())) { betalt = true; kopt(); }
    if (betalt) klart();
    else if (fel) stangd();
    return betalt;
  };
  /* Samma kassa i telefonens webbläsare. Går den att öppna är det kunden som stänger den, och då är inget fel. */
  const iWebben = () => oppnaIWebben(url, () => { fel = false; return stangs(); });
  try {
    const kit = kassadelen();
    kassa ??= new kit.ShopifyCheckout();
    const farg = { webViewBackgroundColor: farger.kalk, headerBackgroundColor: farger.kalk, headerTitleColor: farger.natt, progressIndicatorColor: farger.patio, closeIconTintColor: farger.natt };
    /* Kassan får bara prata med sidan den visar, och skickar ingen statistik. */
    await kassa.setConfig({ title: t("app.korg.kassan"), telemetry: false, allowedMessageOrigins: [new URL(url).origin], appearance: { type: kit.CheckoutAppearanceType.storefront, colors: { ios: farg, android: farg } } });
    kassa.present(url, {
      onComplete: () => { if (!betalt) { betalt = true; kopt(); } },
      onFail: ({ error }) => {
        /* Kvittot får ligga kvar även om något går fel efter köpet. */
        if (betalt) return;
        fel = true;
        console.error(`Kassan gick inte att visa: ${error.code}`);
        /* Kassan lämnar annars kvar en tom yta. Stänger vi den själva kommer inget onDismiss. */
        kassa?.dismiss();
        const k = kit.CheckoutErrorCode;
        const provaWebben = ([k.sdkError, k.unknown, k.webViewNotSupported, k.webContentProcessTerminated] as string[]).includes(error.code);
        if (!provaWebben) return void stangs();
        /* Bladet får glida ner först, så att kunden ser vad som händer. */
        setTimeout(() => void iWebben().catch(stangs), 700);
      },
      onDismiss: () => void stangs(),
    });
  } catch {
    await iWebben();
  }
}
