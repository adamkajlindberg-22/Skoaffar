/** En sida på claude.ai får väga högst 256 MB. HEVC är lika skarpt som AV1 här och väger mindre, så bara det följer med. */
export const FILMFORMAT: readonly (readonly [kodek: string, slut: string])[] = [["hvc1.1.6.L150.B0", "hevc"]];
