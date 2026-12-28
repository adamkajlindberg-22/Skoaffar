import { describe, expect, it } from "vitest";
import { ordersteg } from "@/lib/order";

describe("vad som går att göra med en order", () => {
  const nu = new Date("2026-12-28T12:00:00Z");
  it("paketet går att följa först när det har skickats", () => {
    expect(ordersteg("2026-12-27T10:00:00Z", "UNFULFILLED", nu)).toEqual({ folj: false, angra: true });
    expect(ordersteg("2026-12-20T10:00:00Z", "FULFILLED", nu)).toEqual({ folj: true, angra: true });
  });
  it("ångra visas inte för gamla eller återlämnade köp", () => {
    expect(ordersteg("2026-10-02T10:00:00Z", "FULFILLED", nu)).toEqual({ folj: false, angra: false });
    expect(ordersteg("2026-12-20T10:00:00Z", "RESTOCKED", nu).angra).toBe(false);
  });
});
