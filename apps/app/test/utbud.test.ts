import { exempelskor, sokLista, sortbild, sorter, sorterI, tillfallen, vaggplatser, vaggplatserHog } from "@kardua/shopify";
import { texter } from "@kardua/texter";
import { describe, expect, it } from "vitest";

describe("bredden i appen", () => {
  it("har en friställd bild av varje sort och varje sko, inbyggd i appen", async () => {
    /* Appen har inga typer för Node, och behöver dem bara här. */
    const { existsSync, readFileSync } = await import("node:fs" as string);
    const kod = readFileSync(new URL("../src/lib/bilder.ts", import.meta.url), "utf8");
    const fria = [...Object.values(sortbild), ...exempelskor.flatMap((s) => s.bilder.fri?.replace(/^\/bilder\/|-fri\.webp$/g, "") ?? [])];
    for (const n of new Set(fria)) {
      expect(kod, n).toContain(`"${n}-fri": require(`);
      expect(existsSync(new URL(`../assets/bilder/${n}-fri.webp`, import.meta.url)), n).toBe(true);
    }
  });
  it("visar varje sort på skoväggen, inom fotot och utan att rutorna krockar", () => {
    expect(sorterI(exempelskor)).toEqual(sorter);
    for (const vagg of [vaggplatser, vaggplatserHog]) {
      expect(new Set(vagg.map((p) => p.sort))).toEqual(new Set(sorter));
      expect(vagg.filter((p) => p.gummi)).toHaveLength(1);
      for (const p of vagg) expect([p.x > 0, p.y > 0, p.x + p.b < 100, p.y + p.h < 100]).toEqual([true, true, true, true]);
      for (const [i, a] of vagg.entries()) for (const b of vagg.slice(i + 1)) expect(a.x + a.b <= b.x || b.x + b.b <= a.x || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01, `${a.sort} ${b.sort}`).toBe(true);
    }
  });
  it("varje genväg ger skor, på båda språken", () => {
    for (const sprak of ["sv", "en"] as const) {
      const t = texter[sprak];
      for (const n of tillfallen) expect(sokLista(exempelskor, t.meny.tillfalle[n].sok).length, `${sprak} ${n}`).toBeGreaterThan(0);
      expect(sokLista(exempelskor, t.start.skovaggen.gummistovlar).map((s) => s.namn)).toEqual(["Pöl"]);
    }
  });
});
