import type { Helsko } from "@kardua/shopify";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { hamtaHelsko, lyssnaHela, sparadHelsko } from "./skor";

/** Hela skon, eller null tills den har kommit. Gick det inte försöker den igen när kunden ber om det eller tar fram appen. */
export function useHelsko(handle: string): { hela: Helsko | null; fel: boolean; igen: () => void } {
  /* Felet hör till skon det gällde, så att nästa sko inte börjar med det. */
  const [felPa, sattFelPa] = useState<string | null>(null);
  const [forsok, sattForsok] = useState(0);
  const fel = felPa === handle;
  const igen = () => { sattFelPa(null); sattForsok((n) => n + 1); };
  useEffect(() => {
    let kvar = true;
    void hamtaHelsko(handle).then((finns) => { if (kvar && !finns) sattFelPa(handle); });
    return () => { kvar = false; };
  }, [handle, forsok]);
  useEffect(() => {
    if (!fel) return;
    const lyssnare = AppState.addEventListener("change", (l) => { if (l === "active") { sattFelPa(null); sattForsok((n) => n + 1); } });
    return () => lyssnare.remove();
  }, [fel]);
  const las = () => sparadHelsko(handle);
  return { hela: useSyncExternalStore(lyssnaHela, las, las), fel, igen };
}
