import { en } from "./en";
import { sv } from "./sv";
import type { Guidenamn, Innehall } from "./typer";

export const innehall = (sprak: string): Innehall => (sprak === "en" ? en : sv);
export const guidenamn = Object.keys(sv.guider) as Guidenamn[];
export type * from "./typer";
