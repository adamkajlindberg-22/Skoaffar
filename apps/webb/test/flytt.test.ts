import { describe, expect, it } from "vitest";
import { lasFlytt, skrivFlytt } from "@/lib/flytt";
import type { Hyllsko, Kund } from "@/lib/kund";

const sko = (id: string, mer: Partial<Hyllsko> = {}): Hyllsko => ({ id, handle: "omvag", namn: "Omväg", bild: "/bilder/omvag-fri.webp", form: "lag", eu: 42.5, inre: 283, pris: 1895, material: "lader", vader: ["torrt"], underlag: ["gata"], burna: ["2026-12-01", "2026-12-24"], forut: 12, vardad: "2026-11-30", paVag: false, tillagd: "2026-10-02", svar: "perfekt", ...mer });
const kund: Kund = {
  personer: [{ id: "p-1", namn: "Åsa", par: { vanster: { langd: 264, fel: 1, bredd: 98 }, hoger: { langd: 267, fel: 1 }, metod: "linjal" }, uppdaterad: "2026-12-20T08:00:00.000Z" }],
  aktiv: "p-1", hylla: [sko("s-1"), sko("s-2", { handle: null, namn: "Sommarskorna", eu: null, inre: null, pris: null, vardad: null, svar: null, burna: [] })], svep: [{ handle: "backe", ja: true }, { handle: "torg", ja: false }], stad: "malmo",
};
const packa = (o: unknown) => "0" + Buffer.from(JSON.stringify(o)).toString("base64url");

describe("flytta till en annan enhet", () => {
  it("allt kommer fram som det var", async () => expect(await lasFlytt(await skrivFlytt(kund))).toEqual({ ...kund, personer: [{ ...kund.personer[0], par: { ...kund.personer[0]!.par, vanster: { langd: 264, fel: expect.any(Number), bredd: 98 }, hoger: { langd: 267, fel: expect.any(Number) } } }] }));
  it("egna foton stannar kvar", async () => {
    const m = await lasFlytt(await skrivFlytt({ ...kund, hylla: [sko("s-1", { bild: "data:image/jpeg;base64,AAAA", form: null })] }));
    expect(m?.hylla[0]).toMatchObject({ namn: "Omväg", bild: null, form: null });
  });
  it("en vanlig kund ryms i en kod som går att fotografera", async () => {
    const hylla = Array.from({ length: 6 }, (_, i) => sko(`0b5c1c1e-7a4d-4f0e-9d55-0000000000${10 + i}`, { burna: Array.from({ length: 20 }, (_, d) => `2026-12-${String(d + 1).padStart(2, "0")}`) }));
    expect((await skrivFlytt({ ...kund, hylla })).length).toBeLessThan(1200);
  });
  it.each([null, "", "1", "0{}", "0e30", "1abcdef", "2abc", "0" + "A".repeat(30_000)])("säger nej till %s", async (s) => expect(await lasFlytt(s)).toBeNull());
  it("släpper inte in främmande bilder, kod eller orimliga tal", async () => {
    const m = await lasFlytt(packa({ p: [["x", "<b>Bo", 9000, 0, 260, 0, 0, ""], ["y", "<i>Ida", 260, 9999, 262, 0, 0, "igår"]], h: [["1", "../x", "<script>Sko", "https://exempel.invalid/spion.png", "okänd", 900, -1, -5, "<x>", ["regn", "<b>"], "nej", ["x", 20_000], 1e9, null, 0, null, "bäst"], [], null, "sko"], s: [["a b", 1], ["ok", 1]], a: "z" }));
    expect(m?.personer).toEqual([{ id: "y", namn: "iIda", par: { vanster: { langd: 260, fel: expect.any(Number) }, hoger: { langd: 262, fel: expect.any(Number) }, metod: "linjal" }, uppdaterad: "1970-01-01T00:00:00.000Z" }]);
    expect(m?.hylla).toEqual([{ id: "1", handle: null, namn: "scriptSko", bild: null, form: null, eu: null, inre: null, pris: null, material: "annat", vader: ["regn"], underlag: [], burna: ["2024-10-04"], forut: 0, vardad: null, paVag: false, tillagd: "2026-01-01", svar: null }]);
    expect(m?.svep).toEqual([{ handle: "ok", ja: true }]);
    expect(m?.aktiv).toBe("y");
  });
  it("vägrar en länk som växer till något jättestort", async () => {
    const stor = new Blob([JSON.stringify({ s: [["a", 1]], x: "0".repeat(2_000_000) })]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    expect(await lasFlytt("1" + Buffer.from(await new Response(stor).arrayBuffer()).toString("base64url"))).toBeNull();
  });
});
