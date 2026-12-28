import type { Verktygsnamn } from "./verktygen";

interface Utseende {
  /** Fotot, och den punkt i det som alltid ska synas. Jämför visar två skor bredvid varandra. */
  bilder: [src: string, fokus: string][];
  /** Hur många av tolv kolumner fotot får på dator. */
  bredd: 4 | 5 | 7 | 8 | 12;
}

export const utseende: Record<Verktygsnamn, Utseende> = {
  valj: { bilder: [["/bilder/regn.webp", "50% 66%"], ["/bilder/kontor.webp", "76% 80%"], ["/bilder/dans.webp", "72% 80%"], ["/bilder/backe-par.webp", "66% 56%"]], bredd: 12 },
  fotpasset: { bilder: [["/bilder/fotpass.webp", "62% 40%"]], bredd: 7 },
  rontgen: { bilder: [["/bilder/omvag-rontgen.webp", "50% 46%"]], bredd: 5 },
  matcha: { bilder: [["/bilder/matcha-1.webp", "50% 78%"], ["/bilder/matcha-2.webp", "50% 78%"], ["/bilder/matcha-3.webp", "50% 78%"]], bredd: 12 },
  jamfor: { bilder: [["/bilder/omvag.webp", "50% 50%"], ["/bilder/kvarter.webp", "50% 50%"]], bredd: 4 },
  svep: { bilder: [["/bilder/svep.webp", "78% 50%"]], bredd: 4 },
  fraga: { bilder: [["/bilder/disk.webp", "62% 88%"]], bredd: 4 },
  golvet: { bilder: [["/bilder/torg-par.webp", "62% 78%"]], bredd: 7 },
  studion: { bilder: [["/bilder/studio.webp", "50% 70%"]], bredd: 5 },
  provrundan: { bilder: [["/bilder/provrunda.webp", "72% 78%"]], bredd: 12 },
  hyllan: { bilder: [["/bilder/hyllan-fylld.webp", "46% 50%"]], bredd: 7 },
  dagens: { bilder: [["/bilder/regn.webp", "52% 72%"]], bredd: 5 },
  snorningen: { bilder: [["/bilder/snorning.webp", "50% 40%"]], bredd: 4 },
  packa: { bilder: [["/bilder/packa.webp", "88% 60%"]], bredd: 8 },
  skovard: { bilder: [["/bilder/skovard.webp", "60% 60%"]], bredd: 7 },
  laga: { bilder: [["/bilder/verkstad.webp", "24% 90%"]], bredd: 5 },
};
