import AsyncStorage from "@react-native-async-storage/async-storage";
import { afterEach, expect, it, vi } from "vitest";

const arbete = vi.hoisted(() => ({ skor: vi.fn(), korg: vi.fn(), morgon: vi.fn(), bakgrund: vi.fn() }));
vi.mock("@/lib/skor", () => ({ uppdateraSkor: arbete.skor }));
vi.mock("@/lib/korg", () => ({ hittaKopet: () => {}, hamtaKorg: arbete.korg }));
vi.mock("@/lib/morgon", () => ({ uppdateraMorgonen: arbete.morgon }));
vi.mock("@/lib/bakgrund", () => ({ stallInBakgrund: arbete.bakgrund }));
vi.mock("@/lib/vader", () => ({ hamtaVader: vi.fn() }));
import { skapaForrad } from "@/lib/forrad";
import { kundforrad, laggPaHyllan, svaraSvep, taPa } from "@/lib/kund";
import { rorMorgonen, vakna } from "@/lib/vakna";

const vanta = () => new Promise((f) => setTimeout(f, 0));
afterEach(() => vi.restoreAllMocks());

it("slår ihop snabba ändringar, och den sista hamnar på disken", async () => {
  const skriv = vi.spyOn(AsyncStorage, "setItem");
  const f = skapaForrad("prov.a", { tal: 0 });
  for (let i = 1; i <= 10; i++) f.skriv({ tal: i });
  expect(f.las().tal).toBe(10);
  await vanta();
  expect(skriv).toHaveBeenCalledTimes(1);
  expect(await AsyncStorage.getItem("kardua.prov.a")).toBe('{"tal":10}');
});
it("skriver en gång till om något ändras medan disken arbetar", async () => {
  const f = skapaForrad("prov.b", { tal: 0 });
  f.skriv({ tal: 1 });
  await Promise.resolve();
  f.skriv({ tal: 2 });
  await vanta();
  expect(await AsyncStorage.getItem("kardua.prov.b")).toBe('{"tal":2}');
});
it("säger inte till någon när inget har ändrats", () => {
  const f = skapaForrad("prov.c", { tal: 0 });
  const horde = vi.fn();
  f.lyssna(horde);
  f.skriv((nu) => nu);
  expect(horde).not.toHaveBeenCalled();
  const id = laggPaHyllan({ namn: "Mina" });
  taPa(id, "2026-12-27");
  const forut = kundforrad.las();
  taPa(id, "2026-12-27");
  expect(kundforrad.las()).toBe(forut);
});
it("behåller delarna som inte rörs, så att deras skärmar ligger stilla", () => {
  const id = laggPaHyllan({ namn: "Andra" });
  const forut = kundforrad.las();
  svaraSvep("omvag", true);
  const svept = kundforrad.las();
  expect(svept.hylla).toBe(forut.hylla);
  expect(rorMorgonen(forut, svept)).toBe(false);
  taPa(id, "2026-12-27");
  expect(kundforrad.las().svep).toBe(svept.svep);
  expect(kundforrad.las().hylla[0]).toBe(svept.hylla[0]);
  expect(rorMorgonen(svept, kundforrad.las())).toBe(true);
});
it("hämtar inte om allt när appen bara varit undan ett ögonblick", async () => {
  const nu = Date.now();
  expect([await vakna(nu), await vakna(nu + 5_000), await vakna(nu + 61_000)]).toEqual([true, false, true]);
  expect(arbete.skor).toHaveBeenCalledTimes(2);
  expect(arbete.bakgrund).toHaveBeenCalledTimes(2);
});

it("rör inte det sparade när det inte gick att läsa", async () => {
  await AsyncStorage.setItem("kardua.prov.d", '{"tal":7}');
  const las = vi.spyOn(AsyncStorage, "getItem").mockRejectedValue(new Error("upptaget"));
  const f = skapaForrad("prov.d", { tal: 0 });
  await f.ladda();
  f.skriv({ tal: 1 });
  await vanta();
  las.mockRestore();
  expect(f.las().tal).toBe(1);
  expect(await AsyncStorage.getItem("kardua.prov.d")).toBe('{"tal":7}');
});
it("försöker läsa en gång till innan den ger upp", async () => {
  await AsyncStorage.setItem("kardua.prov.e", '{"tal":7}');
  vi.spyOn(AsyncStorage, "getItem").mockRejectedValueOnce(new Error("upptaget"));
  const f = skapaForrad("prov.e", { tal: 0 });
  await f.ladda();
  expect(f.las().tal).toBe(7);
});
it("lägger trasiga uppgifter åt sidan och fortsätter spara", async () => {
  await AsyncStorage.setItem("kardua.prov.f", '{"tal":');
  const f = skapaForrad("prov.f", { tal: 0 });
  await f.ladda();
  f.skriv({ tal: 2 });
  await vanta();
  expect(await AsyncStorage.getItem("kardua.prov.f")).toBe('{"tal":2}');
  expect(await AsyncStorage.getItem("kardua.prov.f.trasig")).toBe('{"tal":');
});
