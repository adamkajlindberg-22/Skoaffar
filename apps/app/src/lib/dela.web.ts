import type { RefObject } from "react";
import type { ViewInstance } from "react-native";

/* Webbversionen finns bara för att granska skärmarna. Att fota av ytan där skulle kräva ännu ett paket. */
export const kanDela = async (): Promise<boolean> => false;
export const delaYta = async (_: RefObject<ViewInstance | null>, __: string): Promise<void> => {};
