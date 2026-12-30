import type { Sko } from "@kardua/shopify";
import type { ComponentProps } from "react";
import type { Link } from "@/i18n/navigation";

export type Verktygsnamn = "valj" | "fotpasset" | "rontgen" | "matcha" | "jamfor" | "svep" | "fraga" | "golvet" | "studion" | "provrundan" | "hyllan" | "dagens" | "packa" | "snorningen" | "skovard" | "laga";
export type Verktygsgrupp = "hitta" | "prova" | "ha";
type Mal = ComponentProps<typeof Link>["href"];

/** Verktygen efter vad man behöver just nu. */
export const verktygsgrupper: Record<Verktygsgrupp, Verktygsnamn[]> = {
  hitta: ["valj", "fotpasset", "rontgen", "matcha", "jamfor", "svep", "fraga"],
  prova: ["golvet", "studion", "provrundan"],
  ha: ["hyllan", "dagens", "snorningen", "packa", "skovard", "laga"],
};

const vagar: Record<Exclude<Verktygsnamn, "golvet">, Mal> = {
  valj: "/hjalp-mig-valja", fotpasset: "/fotpasset", rontgen: "/skorontgen", matcha: "/matcha", jamfor: "/jamfor", svep: "/svep", fraga: "/fraga", studion: "/studion", provrundan: "/provrundan",
  hyllan: "/skohyllan", dagens: "/dagens-skor", snorningen: "/snorningen", packa: "/packa", skovard: "/skovard", laga: { pathname: "/skovard", query: { visa: "laga" } },
};

const alla = Object.values(verktygsgrupper).flat();
/** Så många verktyg som går att öppna. Utan en sko i 3D finns inte På golvet. */
export const antalVerktyg = (tre: boolean) => alla.length - (tre ? 0 : 1);

/** Vägen till verktyget. På golvet behöver en sko som finns i 3D, och finns ingen sådan visas det inte. */
export const verktygsvag = (n: Verktygsnamn, sko?: Pick<Sko, "handle"> & { kategori: string }): Mal | null =>
  n !== "golvet" ? vagar[n] : sko ? { pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle }, query: { golv: "" } } : null;
