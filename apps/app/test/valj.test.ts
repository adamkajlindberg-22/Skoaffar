import { exempelskor, tillfallen, valjTre } from "@kardua/shopify";
import { texter as delade } from "@kardua/texter";
import { describe, expect, it } from "vitest";
import { nyss, sag } from "@/lib/senast";
import { brukar, fragorna, nastaFraga, sitsen, skalen, type Svar } from "@/lib/valj";
import { verktygsgrupper } from "@/lib/verktygen";

describe("Hjälp mig välja i appen", () => {
  it("ställer bara frågorna som behövs", () => {
    expect(fragorna({}, false)).toEqual(["for", "till", "storlek", "max"]);
    expect(fragorna({ for: "skog" }, false)).toEqual(["for", "storlek", "max"]);
    expect(fragorna({ for: "kontor" }, true)).toEqual(["for", "till", "max"]);
  });
  it("frågar en i taget, och ett vet inte räknas som svar", () => {
    const svar: Svar = {};
    expect(nastaFraga(svar, false)).toBe("for");
    expect(nastaFraga({ for: "kontor" }, false)).toBe("till");
    expect(nastaFraga({ for: "kontor", till: null }, false)).toBe("storlek");
    expect(nastaFraga({ for: "kontor", till: null }, true)).toBe("max");
    expect(nastaFraga({ for: "kontor", till: null, storlek: 42, max: null }, false)).toBeNull();
  });
  it("ger skäl i klartext för varje tillfälle, och aldrig en nyckel", () => {
    for (const f of tillfallen) for (const storlek of [null, 37, 42, 46]) {
      const svar: Svar = { for: f, till: "marin", storlek, max: 1000 };
      const par = storlek ? brukar(storlek) : null;
      for (const v of valjTre(exempelskor, { for: f, till: "marin", max: 1000 }, (s) => sitsen(s, par)).val) {
        const rader = skalen(v, svar, par);
        expect(rader.length, f).toBeGreaterThanOrEqual(3);
        for (const r of rader) { expect(r, `${f} ${v.sko.namn}`).toMatch(/^[A-ZÅÄÖ0-9].*\.$/); expect(r).not.toMatch(/valj\.|matcha\.|passning\.|undefined|null|\{/); }
        if (v.over > 0) expect(rader.at(-1)).toContain("över din gräns");
        if (!par) expect(rader.join()).toContain("Vi vet inte hur den sitter på dig än.");
      }
    }
  });
  it("förklarar varför storleken är en annan än den man brukar ha", () => {
    const rad = (handle: string, f: Svar["for"], eu: number) => { const sko = exempelskor.find((s) => s.handle === handle)!; return skalen({ sko, over: 0, krock: false, sits: sitsen(sko, brukar(eu)) }, { for: f, storlek: eu }, brukar(eu)).find((r) => r.includes("brukar ha"))!; };
    expect(rad("backe", "skog", 42)).toMatch(/^43 .*kort inuti för sin storlek/);
    expect(rad("foaje", "kontor", 42)).toMatch(/^41 .*närmare foten än en sneaker/);
    expect(rad("omvag", "sommar", 42)).toBe("42 borde sitta. Räknat på att du brukar ha 42.");
  });
  it("den som brukar ha 42 får 42 eller storleken intill", () => {
    for (const sko of exempelskor) {
      const rad = skalen({ sko, over: 0, krock: false, sits: sitsen(sko, brukar(42)) }, { for: "kontor", storlek: 42 }, brukar(42)).find((r) => /borde sitta/.test(r));
      if (rad) expect(Math.abs(parseFloat(rad.replace(",", ".")) - 42), sko.namn).toBeLessThanOrEqual(1);
    }
  });
});

describe("flödet i appen", () => {
  it("har ett nästa steg med text på båda språken, och ett foto per verktyg", async () => {
    const { readFileSync } = await import("node:fs" as string);
    const las = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8") as string;
    const fran = [...las("komponenter/Sedan.tsx").matchAll(/(\w+): "(\w+)"/g)].filter((m) => m[1]! in delade.sv.sedan).map((m) => m[1]!);
    expect(fran.length).toBe(10);
    for (const l of [delade.sv, delade.en]) for (const f of fran) expect(Object.keys(l.sedan[f as "rontgen"]).sort()).toEqual(["knapp", "rubrik", "text"]);
    for (const n of Object.values(verktygsgrupper).flat()) expect(las("lib/verktygsbild.ts"), n).toMatch(new RegExp(`^  ${n}: \\[`, "m"));
  });
  it("minns skorna man nyss såg, senast först och en gång var", () => {
    for (const h of ["omvag", "pol", "omvag", "omvag"]) sag(h);
    expect(nyss()).toEqual(["omvag", "pol"]);
    for (let i = 0; i < 12; i++) sag(`sko-${i}`);
    expect(nyss().length).toBe(8);
  });
});
