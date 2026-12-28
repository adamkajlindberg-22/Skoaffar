"use client";

import { skapaForrad } from "./lager";

/** Skorna kunden nyss tittade på, senast först. Glöms när fliken stängs. */
export const senast = skapaForrad<{ skor: string[] }>("senast.v1", { skor: [] }, true);
export const sag = (handle: string) => { if (senast.las().skor[0] !== handle) senast.skriv((s) => ({ skor: [handle, ...s.skor.filter((h) => h !== handle)].slice(0, 9) })); };
