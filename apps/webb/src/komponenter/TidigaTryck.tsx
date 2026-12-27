"use client";

import { useEffect } from "react";

declare global { interface Window { kardua_tidiga?: { b: HTMLButtonElement; t: number }[] } }

/** Ett tryck som är äldre än så här har kunden redan gett upp. Då är det fel att plötsligt utföra det. */
const GILTIGT = 10_000;

/** På en långsam telefon hinner man trycka innan sidan har vaknat. Trycken sparas i layout.tsx och utförs här, en gång per knapp. */
export function TidigaTryck() {
  useEffect(() => {
    for (const { b, t } of window.kardua_tidiga?.splice(0) ?? []) if (b.isConnected && !b.disabled && Date.now() - t < GILTIGT) b.click();
  }, []);
  return null;
}
