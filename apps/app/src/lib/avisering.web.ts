/* Webbversionen finns bara för att granska skärmarna. Den bokar inga aviseringar. */
export type Lov = "ja" | "nej" | "fraga";
export const harLov = async (): Promise<Lov> => "fraga";
export const beOmLov = async (): Promise<Lov> => "ja";
export const avbokaAviseringar = async (): Promise<void> => {};
export const planeraAviseringar = async (_: { titel: string; text: string } | null): Promise<void> => {};
export const bokaKlocka = async (_: number, __: { titel: string; text: string }, ___: string): Promise<boolean> => false;
export const avbokaKlocka = async (): Promise<void> => {};
export type Vag = "/hyllan/dagens" | `/hyllan/vard?${string}`;
export const lyssnaPaTryck = (_: (vag: Vag) => void) => () => {};
export const harRetur = async (_: string): Promise<boolean> => false;
export const avbokaRetur = async (_: string): Promise<void> => {};
export const bokaRetur = async (_: string, __: string, ___: { titel: string; text: string }): Promise<boolean> => false;
