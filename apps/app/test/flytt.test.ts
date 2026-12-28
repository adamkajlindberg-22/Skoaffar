import { exempelskor } from "@kardua/shopify";
import { describe, expect, it } from "vitest";
import { lasKod, skrivKod, taEmot } from "@/lib/flytt";
import { tomKund, type Hyllsko, type Kund } from "@/lib/kund";
import { flyttlank } from "@/lib/sajten";
/* Sajtens egen packning, så att formaten provas mot varandra och inte bara mot sig själva. */
import { lasFlytt, skrivFlytt } from "../../webb/src/lib/flytt";

const sko = (id: string, o: Partial<Hyllsko> = {}): Hyllsko => ({ id, handle: "backe", namn: "Backe", foto: null, eu: 43, pris: 1799, material: "lader", vader: ["regn"], burna: ["2026-05-01"], forut: 2, vardad: null, paVag: false, tillagd: "2026-04-01", ...o });
const kund: Kund = { ...tomKund, fotpass: { id: "p", par: { vanster: { langd: 261, fel: 1 }, hoger: { langd: 264, fel: 1 }, metod: "linjal" }, uppdaterad: "2026-05-02T10:00:00.000Z" }, hylla: [sko("h1", { foto: "eget.jpg" })], stad: "lund", svep: [{ handle: "omvag", ja: true }] };

describe("flytten mellan appen och sajten", () => {
  it("sajten läser det appen skickar, med bild och innermått ur butiken och utan eget foto", async () => {
    const kod = await skrivKod(kund, exempelskor, "Du");
    expect(kod[0]).toBe("1");
    const dar = await lasFlytt(kod);
    expect(dar).toMatchObject({ aktiv: "p", stad: "lund", personer: [{ namn: "Du", par: { hoger: { langd: 264 } } }], hylla: [{ handle: "backe", eu: 43, forut: 2, burna: ["2026-05-01"] }], svep: [{ handle: "omvag", ja: true }] });
    expect(dar!.hylla[0]!.bild).toBe(exempelskor.find((s) => s.handle === "backe")!.bilder.fri);
    expect(JSON.stringify(dar)).not.toContain("eget.jpg");
  });
  it("appen läser det sajten skickar och tar den person som är vald", async () => {
    const dar = await lasFlytt(await skrivKod(kund, exempelskor, "Du"));
    const barn = { ...dar!.personer[0]!, id: "b", namn: "Kim", par: { ...dar!.personer[0]!.par, hoger: { langd: 230, fel: 1 as const }, vanster: { langd: 231, fel: 1 as const } } };
    const kod = await skrivFlytt({ ...dar!, personer: [...dar!.personer, barn], aktiv: "b" });
    const hit = taEmot(tomKund, (await lasKod(kod))!);
    expect(hit.fotpass).toMatchObject({ id: "b", par: { vanster: { langd: 231 } } });
    expect(hit.hylla).toMatchObject([{ handle: "backe", foto: null, eu: 43 }]);
  });
  it("det som redan finns försvinner inte, och samma sko blir inte två", async () => {
    const f = (await lasKod(await skrivKod({ ...kund, hylla: [sko("h1", { burna: ["2026-05-03"] }), sko("h2", { namn: "Ny" })] }, exempelskor, "Du")))!;
    const hit = taEmot({ ...kund, stad: "malmo" }, f);
    expect(hit.hylla.map((s) => s.id)).toEqual(["h1", "h2"]);
    expect(hit.hylla[0]).toMatchObject({ foto: "eget.jpg", burna: ["2026-05-01", "2026-05-03"] });
    expect(hit.stad).toBe("malmo");
  });
  it("äldre mått ersätter inte nyare", async () => {
    const f = (await lasKod(await skrivKod(kund, exempelskor, "Du")))!;
    const nyare = { ...kund.fotpass!, id: "n", uppdaterad: "2026-06-01T10:00:00.000Z" };
    expect(taEmot({ ...tomKund, fotpass: nyare }, f).fotpass).toBe(nyare);
  });
  it("skräp och en länk som packar upp sig till något jättestort läses inte", async () => {
    expect(await lasKod("1abc")).toBeNull();
    const { deflateSync } = await import("fflate");
    const bomb = `1${btoa(String.fromCharCode(...deflateSync(new Uint8Array(3_000_000)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
    expect(bomb.length).toBeLessThan(24_000);
    expect(await lasKod(bomb)).toBeNull();
  });
  it("länken går till kontot på sajten, med koden efter #", () => {
    expect(flyttlank("1abc", "https://exempel.invalid")).toBe("https://exempel.invalid/sv/konto#flytt?d=1abc");
    expect(flyttlank("1abc", null)).toBeNull();
  });
});
