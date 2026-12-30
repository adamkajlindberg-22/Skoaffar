import { describe, expect, it } from "vitest";
import { helgdag, kortnamn, leveransdag } from "../src";

const d = (ar: number, m: number, dag: number, h = 10) => new Date(ar, m - 1, dag, h);
const ord = (x: Date) => `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`;

describe("dagen skorna är framme", () => {
  it("räknar vardagar, och beställningar efter 14 går i väg nästa dag", () => {
    expect(ord(leveransdag(2, d(2026, 3, 2)))).toBe("2026-3-4");
    expect(ord(leveransdag(2, d(2026, 3, 2, 15)))).toBe("2026-3-5");
    expect(ord(leveransdag(1, d(2026, 3, 6)))).toBe("2026-3-9");
  });
  it("lovar aldrig en leverans på en röd dag", () => {
    /* 23 december 2026 är en onsdag. Sedan kommer jul, en helg och nyår. */
    expect(ord(leveransdag(1, d(2026, 12, 23)))).toBe("2026-12-28");
    expect(ord(leveransdag(4, d(2026, 12, 23)))).toBe("2027-1-4");
    expect(ord(leveransdag(1, d(2026, 4, 2)))).toBe("2026-4-7");
  });
  it("vet när de rörliga helgerna är", () => {
    for (const [ar, m, dag] of [[2026, 4, 3], [2026, 4, 6], [2026, 5, 14], [2026, 6, 19], [2027, 3, 26], [2027, 3, 29], [2027, 5, 6], [2027, 6, 25], [2028, 4, 14], [2028, 4, 17]] as const) expect(helgdag(d(ar, m, dag)), `${ar}-${m}-${dag}`).toBe(true);
    for (const [ar, m, dag] of [[2026, 4, 2], [2026, 4, 7], [2026, 6, 26], [2026, 12, 23], [2026, 11, 2]] as const) expect(helgdag(d(ar, m, dag)), `${ar}-${m}-${dag}`).toBe(false);
  });
});

describe("långa namn", () => {
  it("kortas mellan ord, och korta namn rörs inte", () => {
    expect(kortnamn("Backe")).toBe("Backe");
    expect(kortnamn("Sável Ivar Derby Cognac Rubber Sole Water Resistant")).toBe("Sável Ivar Derby Cognac…");
    expect(kortnamn("Nordling & Söner, herrskor i läder", 18)).toBe("Nordling & Söner…");
    expect(kortnamn("X".repeat(80))).toHaveLength(26);
  });
});
