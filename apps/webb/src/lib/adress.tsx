"use client";

import { useSearchParams } from "next/navigation";
import { createContext, Suspense, use, type ReactNode } from "react";

type Fraga = Pick<URLSearchParams, "get" | "toString">;
const tom: Fraga = new URLSearchParams();
const Adress = createContext<Fraga>(tom);

const Las = ({ children }: { children: ReactNode }) => <Adress value={useSearchParams()}>{children}</Adress>;

/**
 * Ger innehållet det som står efter frågetecknet i adressen.
 * Servern skriver ut sidan som om inget stod där, så att allt finns på plats från början och inget hoppar.
 */
export const UrAdressen = ({ children }: { children: ReactNode }) => (
  <Suspense fallback={<Adress value={tom}>{children}</Adress>}><Las>{children}</Las></Suspense>
);

export const useAdress = () => use(Adress);
