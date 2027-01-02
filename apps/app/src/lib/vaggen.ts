/** Från den här bredden får den liggande väggen plats med alla namn. Smalare skärmar får den stående. */
const BRED = 860;

/** Skoväggens mått på en skärm, i punkter: vilken vägg, hur hög, hyllkantens tjocklek och namnens storlek. */
export function vaggen(bredd: number, fontScale: number): { hog: boolean; hojd: number; kant: number; namn: number } {
  const hog = bredd < BRED;
  /* Namnen växer med väggen och med kundens textstorlek, men aldrig så att två namn bredvid varandra går ihop. */
  const namn = Math.min(Math.max(15, bredd * (hog ? 0.022 : 0.0165)) * Math.min(Math.max(fontScale, 1), 1.15), bredd * (hog ? 0.042 : 0.0185));
  return { hog, hojd: hog ? (bredd * 2729) / 2160 : (bredd * 9) / 16, kant: bredd * (hog ? 54 / 1066 : 0.028), namn };
}
