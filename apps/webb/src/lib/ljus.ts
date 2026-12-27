"use client";

/** Ljuset i fotot där skon står: färgen som tre tal och hur ljust det är, 0 till 1. */
export interface Fotoljus { rgb: [number, number, number]; ljus: number }

/** Läser ljuset i fotot runt en punkt, så att skon får samma ton som golvet den står på. */
export function lasLjus(bild: HTMLImageElement, x: number, y: number): Fotoljus {
  const sida = 24;
  const c = document.createElement("canvas");
  c.width = c.height = sida;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const b = bild.naturalWidth * 0.34;
  const h = bild.naturalHeight * 0.26;
  const x0 = Math.min(bild.naturalWidth - b, Math.max(0, x * bild.naturalWidth - b / 2));
  const y0 = Math.min(bild.naturalHeight - h, Math.max(0, y * bild.naturalHeight - h / 2));
  g.drawImage(bild, x0, y0, b, h, 0, 0, sida, sida);
  const { data } = g.getImageData(0, 0, sida, sida);
  const s = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let k = 0; k < 3; k++) s[k]! += (data[i + k]! / 255) ** 2.2;
  const rgb = s.map((v) => v / (sida * sida)) as [number, number, number];
  return { rgb, ljus: Math.min(1, 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) };
}
