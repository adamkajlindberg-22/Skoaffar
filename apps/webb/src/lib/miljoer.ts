/** De fotograferade miljöerna. Fokus är den punkt i bilden som alltid ska synas, i procent. */
export interface Miljobild { ljus: "ljus" | "mork"; fokus: [x: number, y: number]; mobil?: true; film?: string; /** Bildens filnamn, när det inte är samma som miljöns namn. */ fil?: string; /** Filmen spelas en gång och stannar. */ engang?: true }

export const miljoer = {
  "kat-sneakers": { ljus: "ljus", fokus: [68, 74], film: "kat-sneakers" },
  "kat-kangor": { ljus: "mork", fokus: [66, 52], film: "kat-kangor" },
  "kat-ballerinor": { ljus: "mork", fokus: [68, 64], film: "kat-ballerinor" },
  fotpass: { ljus: "mork", fokus: [62, 40] },
  studio: { ljus: "ljus", fokus: [50, 70], film: "studio" },
  paket: { ljus: "ljus", fokus: [60, 60] },
  tack: { ljus: "ljus", fokus: [60, 60], fil: "paket", film: "paket", engang: true },
  skovard: { ljus: "mork", fokus: [60, 60], mobil: true, film: "skovard" },
  verkstad: { ljus: "mork", fokus: [38, 72], film: "verkstad" },
  konto: { ljus: "ljus", fokus: [26, 80], film: "konto" },
  disk: { ljus: "ljus", fokus: [52, 70], film: "disk", engang: true },
  provrunda: { ljus: "mork", fokus: [66, 66] },
  borta: { ljus: "ljus", fokus: [72, 66], film: "borta" },
  /* Dagens skor byter miljö efter vädret. */
  torrt: { ljus: "mork", fokus: [50, 60], mobil: true, film: "steg-kullersten", fil: "underlag-kullersten" },
  varme: { ljus: "mork", fokus: [50, 60], mobil: true, film: "steg-tra", fil: "underlag-tra" },
  regn: { ljus: "mork", fokus: [52, 62], film: "regn" },
  slask: { ljus: "mork", fokus: [50, 60], mobil: true, film: "steg-sno", fil: "underlag-sno" },
  minusgrader: { ljus: "mork", fokus: [50, 60], mobil: true, film: "steg-sno", fil: "underlag-sno" },
} as const satisfies Record<string, Miljobild>;

export type Miljonamn = keyof typeof miljoer;
