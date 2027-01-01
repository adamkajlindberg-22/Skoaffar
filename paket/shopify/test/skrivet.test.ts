import { describe, expect, it } from "vitest";
import { tolkaGanger, tolkaPris, tolkaStorlek } from "../src";

describe("det kunden skriver själv", () => {
  it("läser priset så som folk skriver det, med ören och tusental", () => {
    const par: [string, number][] = [["1299", 1299], ["1 299 kr", 1299], ["1\u00a0299", 1299], ["1.299", 1299], ["1,299.00", 1299], ["1299:-", 1299], ["1299,00", 1299], ["349,50", 350], ["349.5", 350], ["1.299,50 kr", 1300], ["99 kronor", 99]];
    for (const [text, kronor] of par) expect(tolkaPris(text), text).toEqual({ ok: true, kronor });
  });
  it("tomt är ett svar, men det som inte går att läsa sägs", () => {
    for (const text of ["", "  ", "kr"]) expect(tolkaPris(text)).toEqual({ ok: true, kronor: null });
    for (const text of ["abc", "0", "-5", "12,3456", "1299-1499", "1234567"]) expect(tolkaPris(text), text).toEqual({ ok: false });
  });
  it("läser storleken på samma sätt som i butiken", () => {
    expect(["42", "42,5", " 42.5 ", "EU 42", "42 2/3", "42 ½"].map(tolkaStorlek)).toEqual([42, 42.5, 42.5, 42, 42.7, 42.5].map((eu) => ({ ok: true, eu })));
    expect(tolkaStorlek("")).toEqual({ ok: true, eu: null });
    for (const text of ["abc", "270", "0", "9", "UK 8"]) expect(tolkaStorlek(text), text).toEqual({ ok: false });
  });
  it("läser antalet gånger, och tomt är noll", () => {
    expect([tolkaGanger(""), tolkaGanger("20"), tolkaGanger("1 000")]).toEqual([0, 20, 1000].map((antal) => ({ ok: true, antal })));
    for (const text of ["-4", "många", "1,5", "5001"]) expect(tolkaGanger(text).ok, text).toBe(false);
  });
});
