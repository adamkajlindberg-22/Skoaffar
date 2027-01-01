import { afterEach, beforeEach, expect, it, vi } from "vitest";

const { lage } = vi.hoisted(() => ({ lage: { lyssnare: new Set<(l: string) => void>(), oppnade: [] as string[], gar: true } }));
vi.mock("react-native", () => ({
  AppState: { addEventListener: (_: string, f: (l: string) => void) => { lage.lyssnare.add(f); return { remove: () => lage.lyssnare.delete(f) }; } },
  Linking: { openURL: async (u: string) => { if (!lage.gar) throw new Error("nej"); lage.oppnade.push(u); } },
}));
vi.mock("expo-web-browser", () => ({ openBrowserAsync: async (u: string) => { if (!lage.gar) throw new Error("nej"); lage.oppnade.push(`inne ${u}`); return { type: "opened" }; } }));
import { oppnaIWebben } from "@/lib/webblasare";

const sag = async (l: string) => { for (const f of [...lage.lyssnare]) f(l); await new Promise((k) => setTimeout(k, 0)); };
beforeEach(() => { lage.lyssnare.clear(); lage.oppnade = []; lage.gar = true; vi.stubEnv("EXPO_OS", "ios"); });
afterEach(() => vi.unstubAllEnvs());

/* Android svarar så fort webbläsaren har öppnats. Frågar vi då har kunden inte hunnit betala, och skorna blir kvar i korgen efter köpet. */
it.each([["ios", "https://kassa.invalid"], ["android", "inne https://kassa.invalid"]])("%s: frågar varje gång kunden är tillbaka, tills köpet är klart", async (os, oppnad) => {
  vi.stubEnv("EXPO_OS", os);
  const tillbaka = vi.fn(async () => tillbaka.mock.calls.length > 1);
  await oppnaIWebben("https://kassa.invalid", tillbaka);
  expect([lage.oppnade, tillbaka.mock.calls.length]).toEqual([[oppnad], 0]);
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
it.each(["ios", "android"])("%s: säger till när webbläsaren inte går att öppna, och slutar lyssna", async (os) => {
  vi.stubEnv("EXPO_OS", os);
  lage.gar = false;
  await expect(oppnaIWebben("https://kassa.invalid", async () => false)).rejects.toThrow();
  expect(lage.lyssnare.size).toBe(0);
});
