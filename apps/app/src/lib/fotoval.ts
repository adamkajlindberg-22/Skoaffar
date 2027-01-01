import type { Valtfoto } from "./foto";

type Svar = Valtfoto | null | "nekad";

/** Ett foto tar en stund att göra klart. Trycker kunden vidare under tiden väntar vi in fotot, i stället för att gå vidare utan det. */
export function skapaFotoval() {
  let sista: Promise<Svar> | null = null;
  return {
    async valj(hur: () => Promise<Svar>): Promise<Svar> {
      const nu = hur();
      sista = nu;
      try { return await nu; } finally { if (sista === nu) sista = null; }
    },
    /** Fotot som ska användas nu. undefined: det gick inte att läsa, och det har kunden redan fått veta. */
    async invanta(foto: Valtfoto | null): Promise<Valtfoto | null | undefined> {
      if (!sista) return foto;
      try {
        const nytt = await sista;
        return nytt && nytt !== "nekad" ? nytt : foto;
      } catch { return undefined; }
    },
  };
}
