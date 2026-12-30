import type { Miljonamn } from "@/lib/miljoer";

/** Text med länkar skrivna som [text](/vag). En lista blir punkter, och steg blir en numrerad lista. */
export interface Del { id: string; rubrik: string; stycken: (string | string[] | { steg: string[] })[] }
export interface Sida { titel: string; beskrivning: string; rubrik: string; ingress: string; delar: Del[] }
export type Sidnamn = "frakt" | "villkor" | "integritet" | "kakor" | "tillganglighet" | "om" | "reklamation";
export interface Guide extends Sida { bild: string; miljo?: Miljonamn; alt: string; minuter: number; vidare: { text: string; href: "/fotpasset" | "/skorontgen" | "/skovard" | "/fraga" | "/skor" } }
export type Guidenamn = "mata-foten" | "ratt-storlek" | "regn-och-slask" | "skota-lader" | "brollop-pa-gras";
export interface Innehall { sidor: Record<Sidnamn, Sida>; guider: Record<Guidenamn, Guide>; fragor: { fraga: string; svar: string }[] }
