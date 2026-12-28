import { existsSync } from "node:fs";
import { exempelskor, kategoriAv, sok, tolkaFraga } from "@kardua/shopify";
import { texter } from "@kardua/texter";
import { describe, expect, it } from "vitest";
import { blanda, sortbild, sorter, sorterI, tillfallen } from "@/lib/sorter";
import { verktygsgrupper, verktygsvag } from "@/lib/verktygen";

describe("sorterna", () => {
  it("finns alla i menyn, med en bild var", () => {
    expect(new Set(sorter)).toEqual(new Set(Object.values(kategoriAv)));
    for (const h of Object.values(sortbild)) expect(existsSync(new URL(`../public/bilder/${h}-fri.webp`, import.meta.url)), h).toBe(true);
  });
  it("en sort utan skor visas inte", () => expect(sorterI(exempelskor.filter((s) => s.kategori !== "pumps"))).not.toContain("pumps"));
  it("startsidans åtta skor är åtta olika sorter", () => {
    const atta = blanda(exempelskor, 8);
    expect(new Set(atta.map((s) => s.kategori)).size).toBe(8);
    expect(new Set(blanda(exempelskor, 99)).size).toBe(exempelskor.length);
  });
  it.each(["sv", "en"] as const)("varje tillfälle i menyn hittar skor, %s", (sprak) => {
    const forst: Record<string, string[]> = {};
    for (const n of tillfallen) forst[n] = sok(exempelskor, tolkaFraga(texter[sprak].meny.tillfalle[n].sok)).map((t) => t.sko.kategori);
    for (const n of tillfallen) expect(forst[n]!.length, n).toBeGreaterThan(0);
    expect(forst.lopning![0]).toBe("lopskor");
    expect(forst.hemma).toEqual(["tofflor"]);
    expect(forst.sommar!).toContain("sandaler");
    expect(forst.regn!.every((k) => ["kangor", "stovlar"].includes(k))).toBe(true);
    expect(forst.skog![0]).toBe("kangor");
    expect(forst.fest).not.toContain("tofflor");
    expect(forst.kontor!.slice(0, 5)).toContain("finskor");
  });
});

describe("verktygen", () => {
  it("är fjorton, och bara På golvet behöver en sko i 3D", () => {
    const alla = Object.values(verktygsgrupper).flat();
    expect(new Set(alla).size).toBe(14);
    expect(alla.filter((n) => !verktygsvag(n))).toEqual(["golvet"]);
    for (const l of ["sv", "en"] as const) for (const n of alla) expect(texter[l].verktyg[n].text).toBeTruthy();
  });
});
