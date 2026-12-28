import type { Href } from "expo-router";

/** Alla verktyg, i samma grupper och samma ordning som på sajten. Se apps/webb/src/lib/verktygen.ts. */
export const verktygsgrupper = {
  hitta: ["valj", "fotpasset", "rontgen", "matcha", "jamfor", "svep", "fraga"],
  prova: ["golvet", "studion", "provrundan"],
  ha: ["hyllan", "dagens", "snorningen", "packa", "skovard", "laga"],
} as const;
export type Verktygsgrupp = keyof typeof verktygsgrupper;
export type Verktygsnamn = (typeof verktygsgrupper)[Verktygsgrupp][number];

/** På golvet använder kameran på sajten och har ingen egen skärm. */
export const verktygsvag: Record<Exclude<Verktygsnamn, "golvet">, Href> = {
  valj: "/valj", fotpasset: "/fotpass", rontgen: "/rontgen", jamfor: "/jamfor", matcha: "/matcha", svep: "/svep", fraga: "/fraga", studion: "/studion", provrundan: "/hyllan/prova",
  hyllan: "/hyllan", dagens: "/hyllan/dagens", snorningen: "/hyllan/snorning", packa: "/hyllan/packa", skovard: "/hyllan/vard", laga: "/hyllan/laga",
};
