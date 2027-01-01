import { describe, expect, it } from "vitest";
import { bastaFoto, type Motiv, type Vitbild } from "../src";

const bred: Motiv = { x: 0.13, y: 0.11, b: 0.82, h: 0.81, form: 1.778 };
const kvadrat: Motiv = { x: 0.15, y: 0.3, b: 0.7, h: 0.4, form: 1 };
const sidan: Vitbild = { x: 0.1, y: 0.35, b: 0.8, h: 0.35, form: 1, ljus: 1 };
const bakifran: Vitbild = { x: 0.3, y: 0.25, b: 0.4, h: 0.5, form: 1, ljus: 1 };
const stovel: Vitbild = { x: 0.2, y: 0.1, b: 0.6, h: 0.8, form: 1, ljus: 1 };

describe("fotot i listorna", () => {
  it("behåller leverantörens första foto när hela skon syns", () => {
    expect(bastaFoto([kvadrat, sidan], false)).toBe(0);
    expect(bastaFoto([sidan, kvadrat], false)).toBe(0);
  });
  it("byter ett brett foto som klipper skon mot det första där hela skon får plats", () => {
    expect(bastaFoto([bred, bred, sidan, kvadrat], false)).toBe(2);
    expect(bastaFoto([bred, kvadrat, sidan], false)).toBe(1);
  });
  it("tar inte en bild bakifrån av en låg sko, men en hög stövel från sidan", () => {
    expect(bastaFoto([bred, bakifran], false)).toBe(0);
    expect(bastaFoto([bred, bakifran, sidan], false)).toBe(2);
    expect(bastaFoto([bred, stovel], true)).toBe(1);
  });
  it("ändrar inget när inget bättre finns, eller när fotona inte gick att mäta", () => {
    expect(bastaFoto([bred], false)).toBe(0);
    expect(bastaFoto([bred, undefined, bred], false)).toBe(0);
    expect(bastaFoto([undefined, sidan], false)).toBe(0);
  });
});
