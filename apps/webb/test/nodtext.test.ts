import { texter } from "@kardua/texter";
import { describe, expect, it, vi } from "vitest";
import { laddaOm, nodtext } from "@/lib/nodtext";

describe("nödsidan", () => {
  it.each(["sv", "en"] as const)("har samma texter som resten av sajten på %s", (s) => expect(texter[s].gemensamt).toMatchObject(nodtext[s]));
  it("laddar om en gång när en fil saknas, aldrig i en rundgång", () => {
    const lager = new Map<string, string>();
    const reload = vi.fn();
    vi.stubGlobal("sessionStorage", { getItem: (k: string) => lager.get(k) ?? null, setItem: (k: string, v: string) => lager.set(k, v) });
    vi.stubGlobal("location", { reload });
    expect(laddaOm(new Error("Något annat"))).toBe(false);
    expect(laddaOm(new Error("Failed to load chunk /a.js"))).toBe(true);
    expect(laddaOm(new Error("Failed to load chunk /a.js"))).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
