import { expect, it } from "vitest";
import { arVardmaterial, raknasSomVard, skadegrupper, skador, sysslaFor, syslor } from "../src";

it("gummi sköljs av, och får aldrig rådet att impregneras eller krämas", () => {
  expect(syslor.gummi).toEqual(["skolj"]);
  expect(sysslaFor("gummi", "impregnering")).toBe("skolj");
  expect(raknasSomVard("skolj", null)).toBe(false);
});

it("visar sysslan man bad om när materialet tål den", () => {
  expect(sysslaFor("lader", "impregnering")).toBe("impregnering");
  expect(sysslaFor("mocka", "kram")).toBe("borste");
  expect(sysslaFor("lader", null)).toBe("kram");
});

it("känner igen materialen vi kan sköta", () => {
  expect(["lader", "mocka", "textil", "gummi"].every(arVardmaterial)).toBe(true);
  expect(arVardmaterial("annat")).toBe(false);
  expect(arVardmaterial("toString")).toBe(false);
  expect(arVardmaterial(null)).toBe(false);
});

it("varje skada finns på exakt ett ställe på skon", () => {
  const alla = Object.values(skadegrupper).flat();
  expect(new Set(alla).size).toBe(alla.length);
  expect([...alla].sort()).toEqual(Object.keys(skador).sort());
});
