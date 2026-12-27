import { isAvailableAsync, shareAsync } from "expo-sharing";
import type { RefObject } from "react";
import type { ViewInstance } from "react-native";
import { captureRef } from "react-native-view-shot";

export const kanDela = (): Promise<boolean> => isAvailableAsync();

/** Fotar av ytan och öppnar telefonens egen ruta för att spara eller skicka. Inget lämnar telefonen förrän kunden väljer det där. */
export async function delaYta(yta: RefObject<ViewInstance | null>, namn: string): Promise<void> {
  const uri = await captureRef(yta, { format: "jpg", quality: 0.92, fileName: namn });
  await shareAsync(uri, { mimeType: "image/jpeg", UTI: "public.jpeg" });
}
