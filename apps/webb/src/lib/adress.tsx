"use client";

import { useSearchParams } from "next/navigation";
import { createContext, Fragment, Suspense, use, useCallback, useLayoutEffect, useState, type ReactNode } from "react";
import { useArKlient } from "./lager";
import "./tidigatryck";

type Fraga = Pick<URLSearchParams, "get" | "toString">;
const tom: Fraga = new URLSearchParams();
const Adress = createContext<Fraga>(tom);

/** Man bytte sida inne på sajten: adressen är känd från början. */
const Direkt = ({ children }: { children: ReactNode }) => <Adress value={useSearchParams()}>{children}</Adress>;

const Beratta = ({ ge }: { ge: (p: Fraga) => void }) => {
  const p = useSearchParams();
  useLayoutEffect(() => ge(p), [p, ge]);
  return null;
};

/**
 * Sidan kom färdig från servern, som inte vet vad som står efter frågetecknet.
 * Den får stå kvar som den är, med allt man hunnit skriva och välja. Bara om det står något där byggs den om en gång.
 * Ett tryck som kommer mitt i skulle hamna på en knapp som strax är borta. Så länge `kardua_bygger` är över noll
 * väntar det i `tidigatryck.ts`, och görs på den nya knappen.
 */
function Vantande({ children }: { children: ReactNode }) {
  const [a, satt] = useState<{ p: Fraga; start: string | null }>({ p: tom, start: null });
  const ge = useCallback((p: Fraga) => satt((f) => ({ p, start: f.start ?? p.toString() })), []);
  const klar = a.start !== null;
  useLayoutEffect(() => {
    if (klar || location.search.length < 2) return;
    window.kardua_bygger = (window.kardua_bygger ?? 0) + 1;
    ge(new URLSearchParams(location.search));
    return () => { window.kardua_bygger!--; };
  }, [klar, ge]);
  return (
    <Adress value={a.p}>
      <Suspense fallback={null}><Beratta ge={ge} /></Suspense>
      <Fragment key={a.start ?? ""}>{children}</Fragment>
    </Adress>
  );
}

/** Ger innehållet det som står efter frågetecknet i adressen. */
export function UrAdressen({ children }: { children: ReactNode }) {
  const klient = useArKlient();
  const [direkt] = useState(klient);
  return direkt ? <Direkt>{children}</Direkt> : <Vantande>{children}</Vantande>;
}

export const useAdress = () => use(Adress);
