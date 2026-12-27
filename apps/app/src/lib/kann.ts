import * as Haptics from "expo-haptics";

/* Webbläsaren har ingen vibration värd namnet, och en telefon utan motor svarar med fel. Båda får vara tysta. */
const tyst = (gor: () => Promise<void>) => {
  if (process.env.EXPO_OS !== "web") gor().catch(() => {});
};

/** Lampan går in i foten. */
export const kannLampa = () => tyst(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
/** Storleken hoppar till nästa. */
export const kannVal = () => tyst(() => Haptics.selectionAsync());
/** Kortet i Svep släpps iväg, eller hoppar tillbaka. */
export const kannSvep = () => tyst(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
/** Något är klart: fotpasset sparat, paret noterat. */
export const kannKlart = () => tyst(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
