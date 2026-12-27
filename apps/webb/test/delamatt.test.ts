import { describe, expect, it } from "vitest";
import { lasMatt, skrivMatt } from "@/lib/delamatt";
import type { Fotpar } from "@kardua/passform";

const par: Fotpar = { vanster: { langd: 264, fel: 2, bredd: 98 }, hoger: { langd: 267, fel: 2 }, metod: "linjal" };
const las = (q: string) => lasMatt(new URLSearchParams(q));

describe("mått i en länk", () => {
  it("kommer fram som de skickades", () => expect(las(skrivMatt({ namn: "Åsa & Bo", par }))).toEqual({ namn: "Åsa & Bo", par }));
  it("behåller att måtten kom från en sko, som är osäkrare", () => {
    const m = las(skrivMatt({ namn: "", par: { ...par, metod: "sko" } }))!;
    expect(m.par.metod).toBe("sko");
    expect(m.par.vanster.fel).toBeGreaterThan(2);
  });
  it.each(["", "v=264", "v=264&h=abc", "v=20&h=267", "v=264&h=900", "v=230&h=290"])("säger nej till %s", (q) => expect(las(q)).toBeNull());
  it("släpper en orimlig bredd men behåller längden", () => expect(las("v=264&h=267&vb=9000")?.par.vanster).toEqual({ langd: 264, fel: 2 }));
  it("rensar namnet från kod och kapar det", () => {
    expect(las("v=264&h=267&n=" + encodeURIComponent("<b>Maja\n</b>"))?.namn).toBe("bMaja/b");
    expect(las("v=264&h=267&n=" + "a".repeat(90))?.namn).toHaveLength(40);
  });
});
