"use client";

import { useEffect, type RefObject } from "react";

/** På en långsam telefon hinner man börja skriva innan sidan har vaknat. Då står texten redan i fältet, och den ska räknas. */
export function useTidigText(falt: RefObject<HTMLInputElement | HTMLTextAreaElement | null>, satt: (text: string) => void) {
  useEffect(() => { if (falt.current?.value) satt(falt.current.value); }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
