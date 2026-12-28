import { beforeEach, describe, expect, it, vi } from "vitest";
import { skapaForrad } from "../src/lib/lager";

/** Två flikar delar samma minne, och den ena får veta när den andra har skrivit. */
function flikar() {
  const minne = new Map<string, string>();
  const lyssnare: ((e: { key: string; newValue: string | null }) => void)[] = [];
  vi.stubGlobal("localStorage", { getItem: (k: string) => minne.get(k) ?? null, setItem: (k: string, v: string) => minne.set(k, v) });
  vi.stubGlobal("window", { addEventListener: (_: string, f: (typeof lyssnare)[number]) => lyssnare.push(f), removeEventListener: () => {} });
  return { minne, skrevs: (fran: number, k: string) => lyssnare.forEach((f, i) => { if (i !== fran) f({ key: k, newValue: minne.get(k) ?? null }); }) };
}

describe("förrådet i webbläsaren", () => {
  beforeEach(() => vi.unstubAllGlobals());
  const start = { rader: [] as string[], oppen: false };

  it("delar innehållet mellan flikar men inte det som bara gäller fliken", () => {
    const f = flikar();
    const [a, b] = [0, 1].map(() => skapaForrad("prov", start, false, ["oppen"]));
    a!.lyssna(() => {}); b!.lyssna(() => {});
    a!.skriv({ rader: ["omvag"], oppen: true });
    f.skrevs(0, "kardua.prov");
    expect(b!.las()).toEqual({ rader: ["omvag"], oppen: false });
    b!.skriv((nu) => ({ ...nu, rader: [] }));
    f.skrevs(1, "kardua.prov");
    expect(a!.las()).toEqual({ rader: [], oppen: true });
    expect(f.minne.get("kardua.prov")).toBe('{"rader":[]}');
  });

  it("läser inte in en gammal öppen låda", () => {
    const f = flikar();
    f.minne.set("kardua.prov", '{"rader":["torg"],"oppen":true}');
    expect(skapaForrad("prov", start, false, ["oppen"]).las()).toEqual({ rader: ["torg"], oppen: false });
  });
});
