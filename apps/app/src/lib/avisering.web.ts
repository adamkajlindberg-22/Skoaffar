/* Webbversionen finns bara för att granska skärmarna. Den bokar inga aviseringar. */
export type Lov = "ja" | "nej" | "fraga";
export const harLov = async (): Promise<Lov> => "fraga";
export const beOmLov = async (): Promise<Lov> => "ja";
export const avbokaAviseringar = async (): Promise<void> => {};
export const planeraAviseringar = async (_: { titel: string; text: string } | null): Promise<void> => {};
export const lyssnaPaTryck = (_: (vag: "/hyllan/dagens") => void) => () => {};
