import { describe, expect, it } from "vitest";
import { flyttkod, lasFlytt, skrivFlytt, storlekFor, type Flyttat } from "../src";

const k: Flyttat = {
  personer: [{ id: "a", namn: "Du", par: { vanster: { langd: 261, fel: 1 }, hoger: { langd: 264, fel: 1, bredd: 101 }, metod: "linjal" }, uppdaterad: "2026-05-01T10:00:00.000Z" }], aktiv: "a", stad: "lund", svep: [{ handle: "omvag", ja: true }],
  hylla: [{ id: "h", handle: "backe", namn: "Backe", bild: null, form: "hog", eu: 43, inre: 283, pris: 1799, material: "lader", vader: ["regn"], underlag: [], burna: ["2026-05-01", "2026-05-03"], forut: 4, vardad: null, paVag: false, kom: null, tillagd: "2026-04-01", svar: "perfekt" }],
};

describe("flytt mellan sajten och appen", () => {
  it("går fram och tillbaka även utan packare", async () => {
    const kod = await skrivFlytt(k);
    expect(kod[0]).toBe("0");
    expect(await lasFlytt(kod)).toMatchObject({ aktiv: "a", stad: "lund", personer: [{ namn: "Du", par: { hoger: { langd: 264, bredd: 101 } } }], hylla: [{ handle: "backe", eu: 43, burna: ["2026-05-01", "2026-05-03"], svar: "perfekt" }], svep: [{ handle: "omvag", ja: true }] });
  });
  it("hittar koden i en hel länk, i en meddelandetext och ensam", async () => {
    const kod = await skrivFlytt(k);
    expect([`https://exempel.invalid/sv/konto#flytt?d=${kod}`, `  ${kod}\n`, `Mina mått och skor i Kardua https://exempel.invalid/sv/konto#flytt?d=${kod}`].map(flyttkod)).toEqual([kod, kod, kod]);
    expect(["hej", "https://exempel.invalid", ""].map(flyttkod)).toEqual([null, null, null]);
  });
  it("skräp ger inget svar i stället för ett fel", async () => { expect(await lasFlytt("0abc")).toBeNull(); expect(await lasFlytt(null)).toBeNull(); });
});

it("en fot på 260 mm har en vanlig storlek, och en orimlig har ingen", () => {
  expect(storlekFor(260, "sneaker")).toBe(41);
  expect(storlekFor(400, "sneaker")).toBeNull();
});
