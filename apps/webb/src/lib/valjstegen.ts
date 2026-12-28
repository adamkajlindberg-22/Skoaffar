"use client";

import { skapaForrad } from "./lager";

/** Frågorna kunden höll på med när hon gick för att mäta fötterna. Glöms när fliken stängs. */
export const valjstegen = skapaForrad<{ fraga: string }>("valj.v1", { fraga: "" }, true);
