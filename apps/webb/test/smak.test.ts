import { exempelskor, type Sko } from "@kardua/shopify";
import { describe, expect, it } from "vitest";
import { smak, SVEP_ANTAL } from "../src/lib/smak";
import { blanda } from "../src/lib/sorter";

const val = (...handtag: string[]): Sko[] => exempelskor.filter((s) => handtag.includes(s.handle));

describe("smaken efter ett svep", () => {
  it("säger inget om en enda sko", () => expect(smak(val("vals"), val("omvag"))).toEqual({ ord: [], helst: null }));
  it("mörka låga skor", () => {
    const s = smak(val("sent", "kaj", "vals"), val("trapp", "backe", "kvarter", "omvag"));
    expect(s.ord).toContain("morka");
    expect(s.ord).toContain("laga");
    expect(s.ord).not.toContain("ljusa");
  });
  it("gillar man allt finns ingen smak att beskriva utöver det som skiljer", () => expect(smak(exempelskor, exempelskor).ord).toEqual([]));
  it("säger vilken sort man helst tar", () => expect(smak(val("trapp", "backe"), val("omvag")).helst).toBe("kangor"));
  it("aldrig mer än tre ord", () => expect(smak(val("torg", "vals"), []).ord.length).toBeLessThanOrEqual(3));
});

describe("ordningen på korten", () => {
  it("visar varje sko en gång", () => {
    const b = blanda(exempelskor, SVEP_ANTAL);
    expect(new Set(b.map((s) => s.handle)).size).toBe(Math.min(SVEP_ANTAL, exempelskor.length));
  });
  it("börjar inte med två av samma sort", () => {
    const [a, b] = blanda(exempelskor);
    expect(a!.kategori).not.toBe(b!.kategori);
  });
});
