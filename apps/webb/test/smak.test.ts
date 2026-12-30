import { exempelskor, type Sko } from "@kardua/shopify";
import { describe, expect, it } from "vitest";
import { smak, SVEP_ANTAL, valjKort } from "../src/lib/smak";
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

describe("korten i en omgång", () => {
  const slut = (s: Sko): Sko => ({ ...s, storlekar: s.storlekar.map((x) => ({ ...x, iLager: false })) });
  const namn = (skor: Sko[]) => skor.map((s) => s.handle);
  it("har bara skor som går att köpa", () => {
    expect(namn(valjKort(exempelskor.map((s, i) => (i < 5 ? slut(s) : s)))).some((h) => namn(exempelskor.slice(0, 5)).includes(h))).toBe(false);
    expect(valjKort([])).toEqual([]);
  });
  it("visar en färg av varje modell", () => {
    const kort = valjKort(exempelskor);
    for (const s of kort) expect(s.syskon.some((h) => namn(kort).includes(h))).toBe(false);
  });
  it("tar nya skor före dem man redan har svept på, och skor som sitter före andra", () => {
    const alla = namn(valjKort(exempelskor, {}, 99));
    const svepta = alla.slice(0, alla.length - 4);
    expect(new Set(namn(valjKort(exempelskor, { svepta }, 4)))).toEqual(new Set(alla.slice(-4)));
    expect(valjKort(exempelskor, { sitter: (s) => s.kategori === "pumps" || s.kategori === "loafers" }, 2).map((s) => s.kategori).sort()).toEqual(["loafers", "pumps"]);
  });
});
