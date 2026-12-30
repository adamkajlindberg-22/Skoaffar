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

type Textfalt = HTMLInputElement | HTMLTextAreaElement;
/** Det kunden redan har skrivit i sidans fält. */
const skrivet = () => [...document.querySelectorAll<Textfalt>("main input[id], main textarea[id]")]
  .filter((f) => !/^(file|checkbox|radio|range)$/.test(f.type) && f.value && f.value !== f.defaultValue)
  .map((f) => ({ id: f.id, text: f.value, har: f === document.activeElement }));

/** Skriver tillbaka det i de nya fälten, så att React märker det som om kunden skrev. */
function skrivTillbaka(gamla: ReturnType<typeof skrivet>) {
  for (const { id, text, har } of gamla) {
    const f = document.getElementById(id) as Textfalt | null;
    if (!f) continue;
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(f) as object, "value")!.set!.call(f, text);
    f.dispatchEvent(new Event("input", { bubbles: true }));
    if (har) f.focus({ preventScroll: true });
  }
}

/**
 * Sidan kom färdig från servern, som inte vet vad som står efter frågetecknet.
 * Den får stå kvar som den är, med allt man hunnit skriva och välja. Bara om det står något där byggs den om en gång.
 * Ett tryck som kommer mitt i skulle hamna på en knapp som strax är borta. Så länge `kardua_bygger` är över noll
 * väntar det i `tidigatryck.ts`, och görs på den nya knappen. Text som redan är skriven följer med till de nya fälten.
 */
function Vantande({ children }: { children: ReactNode }) {
  const [a, satt] = useState<{ p: Fraga; start: string | null }>({ p: tom, start: null });
  const ge = useCallback((p: Fraga) => satt((f) => ({ p, start: f.start ?? p.toString() })), []);
  const klar = a.start !== null;
  useLayoutEffect(() => {
    if (klar || location.search.length < 2) return;
    window.kardua_bygger = (window.kardua_bygger ?? 0) + 1;
    const text = skrivet();
    ge(new URLSearchParams(location.search));
    /* Bygget är klart först när texten är tillbaka. Annars kan ett väntande formulär skickas tomt. */
    return () => { if (text.length) setTimeout(() => { skrivTillbaka(text); window.kardua_bygger!--; }); else window.kardua_bygger!--; };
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
