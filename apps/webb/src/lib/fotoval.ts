"use client";

import { useState } from "react";
import { krympFoto } from "@/lib/hylla";

/** På en långsam telefon tar ett foto en stund att göra klart. Trycker kunden vidare under tiden väntar vi in fotot, i stället för att gå vidare utan det. */
export function skapaFotoval(krymp: (fil: File, langsta?: number) => Promise<string> = krympFoto) {
  let sista: Promise<string> | null = null;
  return {
    /** Gör klart ett foto. null: kunden hann välja ett nyare. Går det inte att läsa kastas felet, och den som ropade säger det. */
    async gorKlart(fil: File, langsta?: number): Promise<string | null> {
      const nu = krymp(fil, langsta);
      sista = nu;
      try {
        const foto = await nu;
        return sista === nu ? foto : null;
      } catch (e) {
        if (sista !== nu) return null;
        throw e;
      } finally {
        if (sista === nu) sista = null;
      }
    },
    /** Fotot som ska användas nu. undefined: det gick inte att läsa, och det har kunden redan fått veta. */
    async invanta(foto: string | null): Promise<string | null | undefined> {
      while (sista) {
        const nu: Promise<string> = sista;
        try { foto = await nu; } catch { if (sista === nu || !sista) return undefined; continue; }
        if (sista === nu || !sista) break;
      }
      return foto;
    },
  };
}

export const useFotoval = () => useState(() => skapaFotoval())[0];
