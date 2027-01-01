import { afterEach, beforeEach, expect, it, vi } from "vitest";

const { lage } = vi.hoisted(() => ({ lage: { lyssnare: new Set<(l: string) => void>(), oppnade: [] as string[], gar: true } }));
vi.mock("react-native", () => ({
  AppState: { addEventListener: (_: string, f: (l: string) => void) => { lage.lyssnare.add(f); return { remove: () => lage.lyssnare.delete(f) }; } },
  Linking: { openURL: async (u: string) => { if (!lage.gar) throw new Error("nej"); lage.oppnade.push(u); } },
}));
vi.mock("expo-web-browser", () => ({ openBrowserAsync: async (u: string) => { lage.oppnade.push(`inne ${u}`); return { type: "dismiss" }; } }));
import { oppnaIWebben } from "@/lib/webblasare";

const sag = async (l: string) => { for (const f of [...lage.lyssnare]) f(l); await new Promise((k) => setTimeout(k, 0)); };
beforeEach(() => { lage.lyssnare.clear(); lage.oppnade = []; lage.gar = true; vi.stubEnv("EXPO_OS", "ios"); });
afterEach(() => vi.unstubAllEnvs());

it("öppnar Safari på iPhone och frågar varje gång kunden är tillbaka, tills köpet är klart", async () => {
  const tillbaka = vi.fn(async () => tillbaka.mock.calls.length > 1);
  await oppnaIWebben("https://kassa.invalid", tillbaka);
  expect(lage.oppnade).toEqual(["https://kassa.invalid"]);
  await sag("active");
  expect(tillbaka).toHaveBeenCalledTimes(0);
  await sag("background"); await sag("active");
  expect([tillbaka.mock.calls.length, lage.lyssnare.size]).toEqual([1, 1]);
  await sag("background"); await sag("active"); await sag("active");
  expect([tillbaka.mock.calls.length, lage.lyssnare.size]).toEqual([2, 0]);
});
it("lyssnar bara för den senaste kassan", async () => {
  await oppnaIWebben("https://a.invalid", async () => false);
  await oppnaIWebben("https://b.invalid", async () => false);
  expect(lage.lyssnare.size).toBe(1);
});
it("säger till när Safari inte går att öppna, och slutar lyssna", async () => {
  lage.gar = false;
  await expect(oppnaIWebben("https://kassa.invalid", async () => false)).rejects.toThrow();
  expect(lage.lyssnare.size).toBe(0);
});
it("använder webbläsaren inne i appen på Android", async () => {
  vi.stubEnv("EXPO_OS", "android");
  const tillbaka = vi.fn(async () => true);
  await oppnaIWebben("https://kassa.invalid", tillbaka);
  expect([lage.oppnade, tillbaka.mock.calls.length, lage.lyssnare.size]).toEqual([["inne https://kassa.invalid"], 1, 0]);
});
