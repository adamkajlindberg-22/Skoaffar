import { describe, expect, it } from "vitest";
import { platsPa, rader } from "../src/lib/vagg";

describe("skorna på den fotograferade hyllan", () => {
  it("två skor står aldrig på samma plats, och ingen hamnar utanför bilden", () => {
    for (const antal of [1, 2, 3, 6, 7, 12, 31]) {
      const platser = Array.from({ length: antal }, (_, i) => platsPa(i));
      expect(new Set(platser.map((p) => `${p.rad}-${p.kol}`)).size).toBe(antal);
      expect(Math.max(...platser.map((p) => p.rad))).toBeLessThan(rader(antal));
    }
  });
  it("de tre första får varsitt plan", () => {
    expect([0, 1, 2].map((i) => platsPa(i).rad)).toEqual([0, 1, 2]);
  });
});
