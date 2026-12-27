import "./telefon";
import { beforeEach, expect, it, vi } from "vitest";
import { laddaForraden, skapaForrad } from "@/lib/forrad";
import { andraPagaende, borjaOm, harKlocka, raknasSomVard, syslor, vardforrad, visaTid } from "@/lib/vard";

beforeEach(() => borjaOm());

it("räknar ner från 10:00 till 0:00", () => {
  expect([600_000, 599_001, 65_000, 1, 0, -500].map(visaTid)).toEqual(["10:00", "10:00", "1:05", "0:01", "0:00", "0:00"]);
});
it("har klocka bara där krämen ska torka", () => {
  const alla = Object.values(syslor).flat().flatMap((s) => [1, 2, 3].filter((n) => harKlocka(s, n)).map((n) => `${s}${n}`));
  expect([...new Set(alla)]).toEqual(["kram3"]);
});
it("flyttar inte en påminnelse som gäller något annat", () => {
  expect(raknasSomVard("kram", "kram")).toBe(true);
  expect(raknasSomVard("kram", null)).toBe(true);
  expect(raknasSomVard("impregnering", "kram")).toBe(false);
  expect(raknasSomVard("rengoring", null)).toBe(false);
});
it("minns guiden för en sko och en syssla, men inte till nästa dag", () => {
  andraPagaende("a:kram", () => ({ gjort: [1] }));
  andraPagaende("a:kram", (p) => ({ gjort: [...p.gjort, 2], slutar: 5 }));
  expect(vardforrad.las()).toMatchObject({ nyckel: "a:kram", gjort: [1, 2], slutar: 5 });
  andraPagaende("b:kram", () => ({}));
  expect(vardforrad.las()).toMatchObject({ nyckel: "b:kram", gjort: [], slutar: null });
  andraPagaende("b:kram", () => ({ gjort: [1] }));
  vi.useFakeTimers({ now: Date.now() + 36 * 3_600_000 });
  andraPagaende("b:kram", () => ({}));
  vi.useRealTimers();
  expect(vardforrad.las().gjort).toEqual([]);
});
it("läser in ett förråd som kommer till efter starten", async () => {
  await laddaForraden();
  const { default: lada } = await import("@react-native-async-storage/async-storage");
  await lada.setItem("kardua.sen.v1", JSON.stringify({ tal: 7 }));
  const sen = skapaForrad("sen.v1", { tal: 0 });
  await sen.ladda();
  expect(sen.las().tal).toBe(7);
});
