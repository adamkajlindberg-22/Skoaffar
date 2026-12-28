import type { ImageSource } from "expo-image";
import { bild, scener } from "./bilder";
import type { Verktygsnamn } from "./verktygen";

/** Fotot, och punkten i procent. */
export type Verktygsfoto = [source: ImageSource | number, punkt: [x: number, y: number]];
export const punkten = ([x, y]: [number, number]) => ({ left: `${x}%`, top: `${y}%` }) as const;

/** Ett foto per verktyg, och den punkt i det som alltid ska synas. */
export const verktygsbild = (n: Verktygsnamn): Verktygsfoto => foton[n];
const foton: Record<Verktygsnamn, Verktygsfoto> = {
  valj: [scener.dans, [60, 80]],
  fotpasset: [scener.fotpass, [40, 40]],
  rontgen: [bild("/bilder/omvag-rontgen.webp", 600)!, [50, 46]],
  matcha: [scener.kontor, [62, 80]],
  jamfor: [scener.disk, [60, 90]],
  svep: [scener.motas, [50, 60]],
  fraga: [bild("/bilder/foaje.webp", 600)!, [50, 50]],
  golvet: [scener.tra, [50, 70]],
  studion: [scener.studio, [50, 70]],
  provrundan: [scener.provrunda, [60, 78]],
  hyllan: [scener.hyllanFylld, [50, 50]],
  dagens: [scener.regn, [50, 72]],
  snorningen: [scener.snorning, [50, 40]],
  packa: [scener.packa, [80, 60]],
  skovard: [scener.skovard, [50, 60]],
  laga: [scener.verkstad, [30, 80]],
};
