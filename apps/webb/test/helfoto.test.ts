import type { Sko } from "@kardua/shopify";
import { describe, expect, test } from "vitest";
import { fotoAv, HYLLFOTO } from "@/lib/hylla";

const motiv = (b: number) => ({ form: 16 / 9, x: 0.3, y: 0.4, b, h: 0.4 });
const vitt = { form: 1, ljus: 1, x: 0.1, y: 0.3, b: 0.8, h: 0.4 };
const sko = (bilder: object) => ({ bilder: { kort: "kort.jpg", par: "par.jpg", nara: [], ...bilder } }) as unknown as Sko;
const rad = (r: object) => ({ bild: null, form: null, ...r }) as Parameters<typeof fotoAv>[0];

describe("fotot i Ditt skoår", () => {
  test("paret i sin miljö visas när det får plats i rutan", () => expect(fotoAv(rad({}), sko({ motiv: { par: motiv(0.3) } }))).toEqual({ src: "par.jpg", motiv: motiv(0.3) }));
  test("annars visas skon ensam", () => expect(fotoAv(rad({}), sko({ motiv: { par: motiv(0.9) }, vitt }))).toEqual({ src: "kort.jpg", vitt, motiv: undefined }));
  test("ett annat foto av samma sko är en närbild", () => expect(fotoAv(rad({}), sko({ nara: [{ src: "nara.jpg" }] }), true).src).toBe("nara.jpg"));
  test("en friställd bild från leverantören visas hel", () => expect(fotoAv(rad({ bild: "https://cdn.shopify.com/fri.png", form: "lag" }))).toEqual({ src: "https://cdn.shopify.com/fri.png", fri: true }));
  test("våra egna friställda bilder har ett helt foto", () => expect(fotoAv(rad({ bild: "/bilder/omvag-fri.webp", form: "lag" }))).toEqual({ src: "/bilder/omvag.webp" }));
  test("utan foto visas hyllan", () => expect(fotoAv(rad({}))).toEqual({ src: HYLLFOTO }));
});
