import { afterEach, expect, it, vi } from "vitest";
import { tolkaFel } from "@/lib/studion";

const foto = { uri: "file:///foto.jpg", bredd: 900, hojd: 1200 };
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); });

async function medServer(status: number, svar: unknown) {
  vi.stubEnv("EXPO_PUBLIC_KARDUA_ADRESS", "https://kardua.example/");
  vi.resetModules();
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify(svar), { status }));
  vi.stubGlobal("fetch", fetch);
  return { fetch, ...(await import("@/lib/studion")) };
}

it("är stängd utan serveradress, och skickar inget", async () => {
  const { provaIStudion } = await import("@/lib/studion");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect(await provaIStudion(foto, "omvag")).toEqual({ ok: false, fel: "stangd" });
  expect(fetch).not.toHaveBeenCalled();
});

it("skickar fotot som en fil, med sko och läge", async () => {
  const { provaIStudion, fetch } = await medServer(200, { bild: "/bild.jpg", kvar: 1 });
  expect(await provaIStudion(foto, "omvag")).toEqual({ ok: true, bild: "https://kardua.example/bild.jpg", kvar: 1 });
  const [adress, init] = fetch.mock.calls[0]!;
  const form = init.body as FormData;
  expect(adress).toBe("https://kardua.example/api/studion");
  expect(form.get("foto")).toBeInstanceOf(Blob);
  expect([form.get("sko"), form.get("lage")]).toEqual(["omvag", "prova"]);
});

it("ger serverns skäl vidare och litar inte på okända svar", async () => {
  const nej = await medServer(422, { fel: "ingen_person" });
  expect(await nej.provaIStudion(foto, "omvag")).toEqual({ ok: false, fel: "ingen_person" });
  const konstig = await medServer(200, { bild: "javascript:alert(1)" });
  expect(await konstig.provaIStudion(foto, "omvag")).toEqual({ ok: false, fel: "nat" });
  expect([tolkaFel("stor"), tolkaFel("hittepå"), tolkaFel(undefined), tolkaFel("manad")]).toEqual(["bild", "nat", "nat", "manad"]);
});
