import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { exempelskor } from "@kardua/shopify";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/navigation", () => ({ getPathname: () => "/" }));
const { delas, delbild } = await import("@/lib/meta");

const fil = (v: string) => new URL(`../public${v}`, import.meta.url);
const sidor = (m: URL): string[] => readdirSync(m, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? sidor(new URL(`${f.name}/`, m)) : f.name === "page.tsx" ? [readFileSync(new URL(f.name, m), "utf8")] : []));

describe("delade länkar", () => {
  it("har en lätt bild i JPG för varje sko, sort och sida", () => {
    const urSidorna = sidor(new URL("../src/app/", import.meta.url)).flatMap((k) => [...k.matchAll(/sidmeta\(.*?"(\/bilder\/[\w-]+\.webp)"\)/g)].map((m) => m[1]!));
    const guider = [...readFileSync(new URL("../src/innehall/sv.ts", import.meta.url), "utf8").matchAll(/bild: "([^"]+)"/g)].map((m) => m[1]!);
    expect(urSidorna.length).toBeGreaterThan(10);
    for (const b of [undefined, ...urSidorna, ...guider, ...Object.values(delas), ...exempelskor.map((s) => s.bilder.par)]) {
      const v = delbild(b ?? undefined);
      expect(v, String(b)).toMatch(/\.jpg$/);
      expect(existsSync(fil(v)), v).toBe(true);
      expect(statSync(fil(v)).size, v).toBeLessThan(300_000);
    }
  });
  it("ber Shopify om rätt format för riktiga skor", () => {
    const u = new URL(delbild("https://cdn.shopify.com/s/files/1/sko.png?v=3"));
    expect(Object.fromEntries(u.searchParams)).toEqual({ v: "3", width: "1200", height: "630", crop: "center", format: "pjpg" });
  });
});
