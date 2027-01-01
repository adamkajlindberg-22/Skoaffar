import { exempelskor, latt, type Korg, type Sko } from "@kardua/shopify";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "./telefon";

vi.mock("@/lib/bilder", () => ({ bild: (vag: string) => ({ uri: vag }), scener: {} }));
vi.mock("@/lib/foto", () => ({ fotoUri: (n: string) => n }));

/* Appen mot en riktig butik: servern svarar, svarar nej eller inte alls. */
const vitt = { x: 0.1, y: 0.3, b: 0.8, h: 0.4, form: 1, ljus: 1.02 };
const sko: Sko = { ...latt(exempelskor[0]!), id: "1", handle: "riktig", namn: "Riktig sko", exempel: false, bilder: { ...exempelskor[0]!.bilder, kort: "https://cdn.shopify.com/s/a.jpg", vitt, fri: null, form: null } };
const rad = { id: "r", variantId: sko.storlekar[3]!.variantId, handle: sko.handle, namn: sko.namn, detalj: sko.rubrik, eu: sko.storlekar[3]!.eu, antal: 1, pris: { belopp: 999, valuta: "SEK" }, bild: null, leveransdagar: null, leverantor: "x" };
const korg = { id: "k", rader: [rad], summa: { belopp: 999, valuta: "SEK" }, kassa: null, exempel: false } as unknown as Korg;

let anrop: string[] = [];
let svar: (vag: string, init?: RequestInit) => [number, unknown];
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("EXPO_PUBLIC_KARDUA_ADRESS", "https://kardua.invalid/");
  anrop = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const vag = url.replace("https://kardua.invalid", "");
    anrop.push(`${init?.method ?? "GET"} ${vag}`);
    const [status, data] = svar(vag, init);
    if (status === 0) throw new TypeError("inget nät");
    return new Response(JSON.stringify(data), { status });
  });
});

describe("skorna", () => {
  it("utan nät visas aldrig exempelskor i en riktig butik", async () => {
    svar = () => [0, null];
    const { allaSkor, uppdateraSkor } = await import("@/lib/skor");
    await uppdateraSkor();
    expect(allaSkor()).toEqual([]);
  });
  it("hämtas på kundens språk, och de gamla ligger kvar när servern krånglar", async () => {
    svar = () => [200, { skor: [sko] }];
    const { allaSkor, uppdateraSkor } = await import("@/lib/skor");
    await uppdateraSkor();
    expect(anrop).toEqual(["GET /api/skor/sv"]);
    svar = () => [502, { fel: "skor" }];
    await uppdateraSkor();
    expect(allaSkor().map((s) => s.handle)).toEqual(["riktig"]);
  });
});

describe("korgen och kassan", () => {
  it("säger varför det inte gick, med samma ord som sajten", async () => {
    const { laggIKorgen, hamtaKorg } = await import("@/lib/korg");
    const { t } = await import("@/lib/texter");
    svar = () => [409, { fel: "slut" }];
    expect(await laggIKorgen("v")).toBe(false);
    svar = () => [0, null];
    expect(await hamtaKorg()).toBe(false);
    for (const f of ["hamta", "korg", "slut", "farre", "kassa", "slutrad"] as const) expect(t(`korg.fel.${f}`)).not.toBe(`korg.fel.${f}`);
    expect(anrop).toEqual(["POST /api/korg?sprak=sv", "GET /api/korg?sprak=sv"]);
  });
  it("hämtar kassans adress först när kunden går dit, och stannar om något har tagit slut", async () => {
    const { arBetald, hamtaKassan, hamtaKorg, sakerKassa } = await import("@/lib/korg");
    svar = (vag) => (vag.startsWith("/api/kassa") ? [200, { kassa: "https://butik.invalid/kassa" }] : [200, { korg }]);
    await hamtaKorg();
    expect(await hamtaKassan()).toBe("https://butik.invalid/kassa");
    /* En osäker adress öppnas aldrig, och kunden får veta att kassan inte svarar. */
    svar = (vag) => (vag.startsWith("/api/kassa") ? [200, { kassa: "http://butik.invalid/kassa" }] : [200, { korg }]);
    expect(await hamtaKassan()).toBeNull();
    expect([sakerKassa("http://localhost:3106/kassa/1", "http://localhost:3105"), sakerKassa("http://localhost:3106/kassa/1", "https://kardua.se"), sakerKassa("http://localhost.ond.se/", "http://localhost:3105")]).toEqual([true, false, false]);
    expect(await arBetald()).toBe(false);
    svar = () => [409, { fel: "slutrad", korg: { ...korg, rader: [{ ...rad, slut: true }] } }];
    expect(await hamtaKassan()).toBeNull();
    /* En betald korg finns inte längre. Utan nät vet vi inget, och då påstås inget köp. */
    svar = () => [0, null];
    expect(await arBetald()).toBe(false);
    svar = () => [200, { korg: null }];
    expect(await arBetald()).toBe(true);
  });
  it("skorna man köpt ställs på hyllan med bild och mått, och bilden finns kvar när skon har slutat säljas", async () => {
    svar = () => [200, { skor: [sko] }];
    const { uppdateraSkor } = await import("@/lib/skor");
    await uppdateraSkor();
    const { hamtaKassan, hamtaKorg, kopKlart } = await import("@/lib/korg");
    const { kundforrad } = await import("@/lib/kund");
    svar = (vag) => (vag.startsWith("/api/kassa") ? [200, { kassa: "https://butik.invalid/kassa" }] : [200, { korg }]);
    await hamtaKorg(); await hamtaKassan();
    /* Kassan och servern kan båda säga att köpet är klart. Skorna ställs på hyllan en gång. */
    kopKlart(); kopKlart();
    expect(kundforrad.las().hylla).toHaveLength(1);
    const [min] = kundforrad.las().hylla;
    expect(min).toMatchObject({ handle: "riktig", paVag: true, bild: sko.bilder.kort, vitt, typ: sko.typ, eu: rad.eu, pris: 999 });
    const { hyllfoto } = await import("@/lib/hyllfoto");
    /* Har leverantören bytt foto tar det nya över. */
    expect(hyllfoto({ ...min!, bild: "https://cdn.shopify.com/gammal.jpg" }, 84, "https://cdn.shopify.com/gammal.jpg")).toEqual({ sort: "vitt", vag: sko.bilder.kort, vitt });
    svar = () => [200, { skor: [] }];
    await uppdateraSkor();
    expect(hyllfoto(min!)).toEqual({ sort: "vitt", vag: sko.bilder.kort, vitt });
    /* Är fotot borta och skon inte längre i butiken står kartongen där. */
    expect(hyllfoto(min!, 84, sko.bilder.kort)).toMatchObject({ sort: "fri", form: "kartong" });
    expect(hyllfoto({ ...min!, handle: null, bild: null, form: null, vitt: null })).toMatchObject({ sort: "fri", form: "kartong" });
  });
  it("hittar köpet när telefonen stängde appen medan kunden betalade", async () => {
    /* En ny start av appen: minnet är tomt, men det sparade i telefonen finns kvar. */
    const starta = async () => {
      vi.resetModules();
      const [k, { kundforrad }, { laddaForraden }] = [await import("@/lib/korg"), await import("@/lib/kund"), await import("@/lib/forrad")];
      await laddaForraden();
      return { ...k, hylla: () => kundforrad.las().hylla.map((x) => [x.namn, x.paVag]) };
    };
    const tillKassan = async () => {
      svar = (vag) => (vag.startsWith("/api/kassa") ? [200, { kassa: "https://butik.invalid/kassa" }] : [200, { korg }]);
      const app = await starta();
      await app.hamtaKorg(); await app.hamtaKassan(); await new Promise((f) => setTimeout(f, 5));
      return app;
    };
    await tillKassan();
    /* Skon från provet ovanför står redan på hyllan. */
    /* Utan nät och med korgen kvar hos Shopify vet vi inget, och då påstås inget köp. */
    const app = await starta(), fore = app.hylla().length;
    app.hittaKopet(await app.hamtaKorg());
    svar = () => [0, null];
    app.hittaKopet(await app.hamtaKorg());
    expect(app.hylla()).toHaveLength(fore);
    svar = () => [200, { korg: null }];
    const senare = await starta(), hamtad = await senare.hamtaKorg();
    senare.hittaKopet(hamtad, Date.now() + 8 * 86_400_000);
    expect(senare.hylla()).toHaveLength(fore);
    senare.hittaKopet(hamtad); senare.hittaKopet(hamtad);
    expect(senare.hylla().slice(fore)).toEqual([["Riktig sko", true]]);
    /* Den som ändrar i korgen efter kassan har inte köpt den. */
    const angrat = await tillKassan();
    svar = () => [200, { korg: null }];
    await angrat.andraAntal("r", 0);
    angrat.hittaKopet(await angrat.hamtaKorg());
    expect(angrat.hylla()).toHaveLength(fore + 1);
  });
});
