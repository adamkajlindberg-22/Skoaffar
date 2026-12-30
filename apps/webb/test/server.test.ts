import { afterEach, describe, expect, it, vi } from "vitest";
import { lasForm, lasJson, lasKropp } from "../src/lib/server/kropp";
import { prova } from "../src/lib/server/studio";
import { ipAv } from "../src/lib/server/ursprung";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("kundens adress", () => {
  const fran = (h: Record<string, string>) => ipAv({ headers: new Headers(h) } as Parameters<typeof ipAv>[0]);
  it("går inte att hitta på", () => {
    const pahittad = { "x-vercel-forwarded-for": "1.1.1.1", "cf-connecting-ip": "2.2.2.2", "x-forwarded-for": "3.3.3.3, 198.51.100.7" };
    expect(fran(pahittad)).toBe("198.51.100.7");
    vi.stubEnv("VERCEL", "1");
    expect(fran({ ...pahittad, "x-vercel-forwarded-for": "198.51.100.8" })).toBe("198.51.100.8");
    vi.stubEnv("KARDUA_IP_HUVUD", "cf-connecting-ip");
    expect(fran({ ...pahittad, "cf-connecting-ip": "198.51.100.9" })).toBe("198.51.100.9");
    expect(fran({ "x-forwarded-for": "3.3.3.3" })).toBe("okand");
  });
});

describe("det som skickas in", () => {
  const strom = (delar: number, storlek: number) => new Request("http://x.invalid", { method: "POST", duplex: "half", body: new ReadableStream({ start(c) { for (let i = 0; i < delar; i++) c.enqueue(new Uint8Array(storlek)); c.close(); } }) } as RequestInit);
  it("slutar läsa när det blir för mycket, även när längden inte står i huvudet", async () => {
    expect(await lasKropp(strom(10, 1000), 5000)).toBe("stor");
    expect(await lasKropp(strom(4, 1000), 5000)).toHaveLength(4000);
    expect(await lasForm(strom(10, 1000), 5000)).toBe("stor");
  });
  it("läser json och formulär, och säger nej till skräp", async () => {
    const skicka = (body: BodyInit) => new Request("http://x.invalid", { method: "POST", body });
    expect(await lasJson(skicka('{"a":"å"}'))).toEqual({ a: "å" });
    expect(await lasJson(skicka("inte json"))).toBeNull();
    expect(await lasJson(skicka(`"${"a".repeat(30_000)}"`))).toBeNull();
    const f = new FormData(); f.set("text", "hej"); f.set("foto", new Blob([new Uint8Array(3)], { type: "image/jpeg" }));
    const svar = await lasForm(skicka(f), 5000);
    expect(svar instanceof FormData && [svar.get("text"), (svar.get("foto") as Blob).size]).toEqual(["hej", 3]);
    expect(await lasForm(skicka("inget formulär"), 5000)).toBeNull();
  });
});

describe("Studions reserv", () => {
  it("tar vid när FASHN inte svarar, men bara om nyckeln finns", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const anrop: string[] = [];
    vi.stubGlobal("fetch", async (u: string) => { anrop.push(new URL(u).hostname); return u.includes("fashn") ? new Response("{}", { status: 500 }) : Response.json({ images: [{ url: "data:image/jpeg;base64,AA" }] }); });
    vi.stubEnv("FASHN_API_KEY", "a");
    await expect(prova("f", "s")).rejects.toThrow("500");
    vi.stubEnv("FAL_KEY", "b");
    expect(await prova("f", "s")).toBe("data:image/jpeg;base64,AA");
    expect(anrop).toEqual(["api.fashn.ai", "api.fashn.ai", "fal.run"]);
  });
});
