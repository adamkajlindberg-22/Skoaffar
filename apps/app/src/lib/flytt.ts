import { lasFlytt, skrivFlytt, type Flyttat, type Flyttsko } from "@kardua/passform";
import { franButik, type Sko } from "@kardua/shopify";
import { deflateSync, Inflate } from "fflate";
import { arStad } from "./stader";
import type { Hyllsko, Kund } from "./kund";

/* Telefonen har ingen egen uppackare. Formatet delas med sajten och ligger i @kardua/passform. */
const packa = (d: Uint8Array) => deflateSync(d);
function packaUpp(d: Uint8Array, hogst: number): Uint8Array {
  const delar: Uint8Array[] = [];
  let langd = 0;
  const upp = new Inflate((del) => {
    langd += del.length;
    if (langd > hogst) throw new Error("för stor");
    delar.push(del);
  });
  upp.push(d, true);
  const allt = new Uint8Array(langd);
  let i = 0;
  for (const del of delar) { allt.set(del, i); i += del.length; }
  return allt;
}

/** Hyllans sko så som sajten sparar den. Bilden och innermåttet hämtas ur butiken, om skon kommer därifrån. */
function tillSajten(s: Hyllsko, butiken: readonly Sko[]): Flyttsko {
  const ur = butiken.find((x) => x.handle === s.handle);
  const fran = ur && franButik(ur, s.eu);
  return {
    id: s.id, handle: s.handle, namn: s.namn, bild: s.bild ?? fran?.bild ?? null, form: s.bild ? (s.form ?? null) : (fran?.form ?? null), eu: s.eu, inre: s.inre ?? fran?.inre ?? null, pris: s.pris,
    material: s.material, vader: s.vader, underlag: s.underlag ?? fran?.underlag ?? [], burna: s.burna, forut: s.forut ?? 0, vardad: s.vardad, paVag: s.paVag, kom: s.kom, tillagd: s.tillagd, svar: s.svar ?? null,
  };
}

/** Allt kunden har sparat, som en kod att lägga i en länk. */
export const skrivKod = (k: Kund, butiken: readonly Sko[], du: string): Promise<string> => skrivFlytt({
  personer: k.fotpass ? [{ ...k.fotpass, namn: du }] : [], aktiv: k.fotpass?.id ?? null, stad: k.stad, svep: k.svep, hylla: k.hylla.map((s) => tillSajten(s, butiken)),
}, packa);

export const lasKod = (kod: string | null): Promise<Flyttat | null> => lasFlytt(kod, packaUpp);

/** Lägger det som kom med länken till det som redan finns. Inget försvinner. Appen har ett fotpass, och det nyaste gäller. */
export function taEmot(k: Kund, f: Flyttat): Kund {
  const person = f.personer.find((p) => p.id === f.aktiv) ?? f.personer[0];
  const nyast = person && (!k.fotpass || person.uppdaterad > k.fotpass.uppdaterad) ? { id: person.id, par: person.par, uppdaterad: person.uppdaterad } : k.fotpass;
  const med = new Map(f.hylla.map((s) => [s.id, s]));
  const finns = new Set(k.hylla.map((s) => s.id));
  return {
    ...k, fotpass: nyast, stad: k.stad ?? (arStad(f.stad) ? f.stad : null),
    hylla: [
      ...k.hylla.map((s) => { const m = med.get(s.id); return m ? { ...s, burna: [...new Set([...s.burna, ...m.burna])].sort(), forut: Math.max(s.forut ?? 0, m.forut), paVag: s.paVag && m.paVag, kom: s.kom ?? m.kom, svar: s.svar ?? m.svar } : s; }),
      ...f.hylla.filter((s) => !finns.has(s.id)).map(({ id, handle, namn, bild, form, inre, underlag, eu, pris, material, vader, burna, forut, vardad, paVag, kom, tillagd, svar }): Hyllsko => ({ id, handle, namn, foto: null, bild, form, inre, underlag, eu, pris, material, vader, burna, forut, vardad, paVag, kom, tillagd, svar })),
    ],
    svep: [...f.svep.filter((s) => !k.svep.some((x) => x.handle === s.handle)), ...k.svep],
  };
}
