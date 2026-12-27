"use client";

/** Ljuset i fotot där skon står: färgen som tre tal och hur ljust det är, 0 till 1. */
export interface Fotoljus { rgb: [number, number, number]; ljus: number }

/** Fotot i frimärksstorlek. Räcker för att läsa ljuset, och läses många gånger i sekunden när skon flyttas. */
const SIDA = 72;
const linjar = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
let senaste: { kalla: string; data: Uint8ClampedArray } | null = null;
function frimarke(bild: HTMLImageElement): Uint8ClampedArray {
  const kalla = bild.currentSrc || bild.src;
  if (senaste?.kalla === kalla) return senaste.data;
  const c = document.createElement("canvas");
  c.width = c.height = SIDA;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(bild, 0, 0, SIDA, SIDA);
  senaste = { kalla, data: g.getImageData(0, 0, SIDA, SIDA).data };
  return senaste.data;
}

/** Läser ljuset i fotot runt en punkt, så att skon får samma ton som golvet den står på. */
export function lasLjus(bild: HTMLImageElement, x: number, y: number): Fotoljus {
  const data = frimarke(bild);
  const b = Math.round(SIDA * 0.34);
  const h = Math.round(SIDA * 0.26);
  const x0 = Math.min(SIDA - b, Math.max(0, Math.round(x * SIDA - b / 2)));
  const y0 = Math.min(SIDA - h, Math.max(0, Math.round(y * SIDA - h / 2)));
  const s = [0, 0, 0];
  for (let r = y0; r < y0 + h; r++) for (let k0 = x0; k0 < x0 + b; k0++) for (let k = 0; k < 3; k++) s[k]! += linjar[data[(r * SIDA + k0) * 4 + k]!]!;
  const rgb = s.map((v) => v / (b * h)) as [number, number, number];
  return { rgb, ljus: Math.min(1, 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) };
}
