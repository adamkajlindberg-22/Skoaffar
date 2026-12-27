import { vi } from "vitest";

/* Telefonens delar som logiken lutar sig mot. Lådan och språket räcker för det som testas här. */
const lada = new Map<string, string>();
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: { getItem: async (k: string) => lada.get(k) ?? null, setItem: async (k: string, v: string) => void lada.set(k, v) },
}));
vi.mock("expo-localization", () => ({ getLocales: () => [{ languageCode: "sv" }] }));
vi.mock("expo-file-system", () => ({
  File: class extends Blob {
    constructor(readonly uri: string) { super(["foto"], { type: "image/jpeg" }); }
  },
}));
