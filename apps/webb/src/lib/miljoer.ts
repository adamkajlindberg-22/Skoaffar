/** De fotograferade miljöerna. Fokus är den punkt i bilden som alltid ska synas, i procent. */
export interface Miljobild { ljus: "ljus" | "mork"; fokus: [x: number, y: number]; mobil?: true; film?: string }

export const miljoer = {
  "kat-sneakers": { ljus: "ljus", fokus: [68, 74] },
  "kat-kangor": { ljus: "mork", fokus: [66, 52] },
  "kat-ballerinor": { ljus: "ljus", fokus: [68, 64] },
  skovard: { ljus: "mork", fokus: [60, 60], mobil: true, film: "skovard" },
  verkstad: { ljus: "mork", fokus: [38, 72] },
  konto: { ljus: "ljus", fokus: [26, 80] },
  borta: { ljus: "ljus", fokus: [72, 66] },
} as const satisfies Record<string, Miljobild>;

export type Miljonamn = keyof typeof miljoer;
