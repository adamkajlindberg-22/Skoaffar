import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** En webbläsare, ett konto på servern och ett nät som går att klippa. */
async function enhet(kontot: { data: Record<string, unknown> | null; version: number }) {
  vi.resetModules();
  const minne = new Map<string, string>(), lyssnare = new Map<string, () => void>();
  const nat = { lage: "bra" as "bra" | "borta" | "hanger" | "nekar" | "trasig", hamtat: 0, sparat: 0 };
  const sida = { visibilityState: "visible", documentElement: { lang: "sv" }, addEventListener: (n: string, f: () => void) => lyssnare.set(n, f), removeEventListener: (n: string) => lyssnare.delete(n) };
  vi.stubGlobal("localStorage", { getItem: (k: string) => minne.get(k) ?? null, setItem: (k: string, v: string) => minne.set(k, v) });
  vi.stubGlobal("window", { addEventListener: (n: string, f: () => void) => lyssnare.set(n, f), removeEventListener: (n: string) => lyssnare.delete(n) });
  vi.stubGlobal("document", sida);
  vi.stubGlobal("fetch", (vag: string, val: RequestInit = {}) => {
    if (val.method === "PUT") nat.sparat++; else nat.hamtat++;
    if (nat.lage === "borta") return Promise.reject(new TypeError("nätet"));
    if (nat.lage === "hanger") return new Promise((_, nej) => val.signal!.addEventListener("abort", () => nej(new DOMException("avbrutet", "AbortError"))));
    const svara = (status: number, kropp: unknown = {}) => Promise.resolve({ status, ok: status < 300, json: async () => structuredClone(kropp) });
    if (nat.lage === "nekar") return svara(401);
    if (val.method !== "PUT") return svara(200, { data: kontot.data, version: String(kontot.version) });
    if (nat.lage === "trasig") return svara(400);
    if (new URL(vag, "https://kardua.se").searchParams.get("version") !== String(kontot.version)) return svara(409);
    /* Databasen ordnar fälten på sitt eget sätt. */
    kontot.data = Object.fromEntries(Object.entries(JSON.parse(val.body as string) as object).reverse());
    kontot.version++;
    return svara(200);
  });
  const { foljKontot, kontoforrad } = await import("../src/lib/konto");
  const { kundforrad } = await import("../src/lib/kund");
  kontoforrad.skriv((k) => ({ ...k, inloggad: true }));
  return { nat, foljKontot, kontoforrad, kundforrad, sida, hand: (n: string) => lyssnare.get(n)?.() };
}
const par = { vanster: { langd: 251, fel: 1 }, hoger: { langd: 253, fel: 1 }, metod: "linjal" } as never;
const maja = { id: "p", namn: "Maja", par, uppdaterad: "2026-12-01T10:00:00.000Z" };
const antal = (k: { data: Record<string, unknown> | null }) => (k.data?.personer as unknown[] | undefined)?.length ?? 0;
const ga = (s: number) => vi.advanceTimersByTimeAsync(s * 1000);

describe("sparandet i kontot", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("laddar inte upp hyllan igen när inget har ändrats", async () => {
    const konto = { data: null, version: 1 }, e = await enhet(konto);
    e.kundforrad.skriv((k) => ({ ...k, personer: [maja], aktiv: "p" }));
    const sluta = e.foljKontot(); await ga(1);
    expect([antal(konto), e.nat.sparat]).toEqual([1, 1]);
    sluta();
    const igen = e.foljKontot(); await ga(1);
    expect([e.nat.hamtat, e.nat.sparat]).toEqual([2, 1]);
    expect(e.kontoforrad.las().sparat).not.toBeNull();
    igen();
  });

  it("försöker igen när nätet har varit borta, och slutar när det är sparat", async () => {
    const konto = { data: null, version: 1 }, e = await enhet(konto), sluta = e.foljKontot(); await ga(1);
    e.nat.lage = "borta";
    e.kundforrad.skriv((k) => ({ ...k, personer: [maja], aktiv: "p" })); await ga(3);
    expect(antal(konto)).toBe(0);
    e.nat.lage = "bra"; await ga(4);
    expect(antal(konto)).toBe(1);
    const nu = e.nat.hamtat; await ga(900);
    expect(e.nat.hamtat).toBe(nu);
    sluta();
  });

  it("försöker direkt när telefonen får nät igen", async () => {
    const konto = { data: null, version: 1 }, e = await enhet(konto), sluta = e.foljKontot(); await ga(1);
    e.nat.lage = "borta";
    e.kundforrad.skriv((k) => ({ ...k, personer: [maja], aktiv: "p" })); await ga(30);
    e.nat.lage = "bra"; e.hand("online"); await ga(0.1);
    expect(antal(konto)).toBe(1);
    sluta();
  });

  it("ett anrop som aldrig svarar hindrar inte nästa", async () => {
    const konto = { data: null, version: 1 }, e = await enhet(konto);
    e.nat.lage = "hanger";
    const sluta = e.foljKontot(); await ga(10);
    e.kundforrad.skriv((k) => ({ ...k, personer: [maja], aktiv: "p" })); await ga(10);
    e.nat.lage = "bra"; await ga(61);
    expect(antal(konto)).toBe(1);
    sluta();
  });

  it("sparar direkt när man låser telefonen", async () => {
    const konto = { data: null, version: 1 }, e = await enhet(konto), sluta = e.foljKontot(); await ga(1);
    e.kundforrad.skriv((k) => ({ ...k, personer: [maja], aktiv: "p" })); await ga(0.2);
    expect(antal(konto)).toBe(0);
    e.sida.visibilityState = "hidden"; e.hand("visibilitychange"); await ga(0.1);
    expect(antal(konto)).toBe(1);
    sluta();
  });

  it("tjatar inte när servern har sagt nej", async () => {
    const konto = { data: null, version: 1 }, e = await enhet(konto);
    e.kundforrad.skriv((k) => ({ ...k, personer: [maja], aktiv: "p" }));
    e.nat.lage = "trasig";
    const sluta = e.foljKontot(); await ga(900);
    expect([e.nat.hamtat, e.nat.sparat]).toEqual([1, 1]);
    e.nat.lage = "nekar"; e.kundforrad.skriv((k) => ({ ...k, stad: "Malmö" })); await ga(900);
    expect(e.nat.hamtat).toBe(3);
    expect(e.kontoforrad.las().inloggad).toBe(false);
    sluta();
  });

  it("det man tar bort medan allt laddas upp är borta", async () => {
    const konto = { data: { personer: [maja], aktiv: "p", hylla: [], svep: [], stad: null } as Record<string, unknown>, version: 7 }, e = await enhet(konto), sluta = e.foljKontot(); await ga(0.1);
    expect(e.kundforrad.las().personer).toHaveLength(1);
    e.kundforrad.skriv((k) => ({ ...k, personer: [], aktiv: null })); await ga(3);
    expect([antal(konto), e.kundforrad.las().personer.length]).toEqual([0, 0]);
    sluta();
  });
});
