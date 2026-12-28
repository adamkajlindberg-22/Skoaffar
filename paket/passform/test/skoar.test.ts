import { describe, expect, it } from "vitest";
import { skoar } from "../src/skoar";
import type { Hyllpar } from "../src/hylla";

type Par = Hyllpar & { tillagd: string; namn: string };
const sko = (namn: string, over: Partial<Par> = {}): Par => ({ namn, pris: 1200, burna: [], forut: 0, vardad: null, material: "lader", vader: [], paVag: false, svar: null, tillagd: "2026-01-10", ...over }) as Par;
const fredagar = ["2026-11-06", "2026-11-13", "2026-11-20", "2026-11-27", "2026-12-04"];
const blandat = ["2026-11-09", "2026-11-17", "2026-11-25", "2026-12-03"];

describe("skoåret", () => {
  it("räknar varje dag en gång, även när två par var ute", () => {
    const a = skoar([sko("a", { burna: ["2026-12-01", "2026-12-02"] }), sko("b", { burna: ["2026-12-02"] })], "2026-12-28");
    expect(a.dagar).toBe(2);
    expect(a.ganger).toBe(3);
  });
  it("tar bara med det senaste året, men alla gånger för mest och pris", () => {
    const a = skoar([sko("a", { burna: ["2025-11-01", "2026-12-01"], forut: 10 })], "2026-12-28");
    expect(a.dagar).toBe(1);
    expect(a.mest!.ganger).toBe(12);
    expect(a.varde!.perGang).toBe(100);
  });
  it("säger en veckodag först när det finns tillräckligt att gå på", () => {
    const a = skoar([sko("jobb", { burna: blandat }), sko("fest", { burna: fredagar })], "2026-12-28");
    expect(a.veckodag).toMatchObject({ dag: 5, sko: { namn: "fest" } });
    expect(skoar([sko("a", { burna: fredagar })], "2026-12-28").veckodag).toBeNull();
    expect(skoar([sko("a", { burna: [...blandat, "2026-12-07", "2026-12-08", "2026-12-16", "2026-12-24"] })], "2026-12-28").veckodag).toBeNull();
  });
  it("hittar paret som stått stilla, men aldrig det som går mest eller är på väg", () => {
    const a = skoar([sko("mest", { burna: ["2026-02-01"], forut: 80 }), sko("glömd", { burna: ["2026-08-30"] }), sko("ny", { tillagd: "2026-12-20" }), sko("väg", { paVag: true })], "2026-12-28");
    expect(a.glomd).toMatchObject({ dagar: 120, sko: { namn: "glömd" } });
    expect(skoar([sko("ensam", { burna: ["2026-01-12"] })], "2026-12-28").glomd).toBeNull();
  });
  it("en tom hylla ger inget", () => {
    expect(skoar([], "2026-12-28")).toEqual({ dagar: 0, ganger: 0, mest: null, varde: null, veckodag: null, glomd: null });
  });
});
