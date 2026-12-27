"use client";

import { useEffect } from "react";
import { foljKontot, useInloggad } from "@/lib/konto";

/** Sparar fotpass, hylla och smak i kontot medan man är inloggad. Syns inte. */
export function Synk() {
  const inloggad = useInloggad();
  useEffect(() => (inloggad ? foljKontot() : undefined), [inloggad]);
  return null;
}
