import type { Hyllpar } from "@kardua/passform";
import type { Fargnyckel, Materialnyckel, Sko, Underlag, Vader } from "@kardua/shopify";
import type { Hyllform, Hyllsko } from "./kund";

/** Sorterna man kan ställa på hyllan utan att skon är köpt här. Varje sort lånar ett friställt foto. */
export const sorter = {
  sneaker: { form: "lag", vader: ["torrt", "varme"], foto: { konjak: "omvag", vit: "kvarter", svart: "sent", marin: "kaj" } },
  kanga: { form: "hog", vader: ["regn", "slask", "minusgrader"], foto: { brun: "backe", konjak: "trapp" } },
  ballerina: { form: "ballerina", vader: ["torrt", "varme"], foto: { vinrod: "torg", svart: "vals" } },
} as const satisfies Record<string, { form: Hyllform; vader: Vader[]; foto: Partial<Record<Fargnyckel, string>> }>;
export type Sort = keyof typeof sorter;

export const formFor = (sko: Pick<Sko, "typ">): Hyllform => (sko.typ === "kanga" ? "hog" : sko.typ === "ballerina" || sko.typ === "pump" ? "ballerina" : "lag");

/** En sko ur butiken, så som den ställs på hyllan. */
export const franButik = (sko: Sko): Pick<Hyllsko, "handle" | "namn" | "bild" | "form" | "pris" | "material" | "vader" | "underlag"> => ({
  handle: sko.handle, namn: sko.namn, bild: sko.bilder.fri ?? sko.bilder.kort, form: sko.bilder.fri ? formFor(sko) : null, pris: sko.pris.belopp, material: sko.material.ovandel ?? "annat", vader: [...sko.vader], underlag: [...sko.underlag],
});

/** Vad hyllan visar innan man har ställt dit något eget. Talen är exempel. */
const exempeltal: [handle: string, ganger: number, paVag?: true][] = [["omvag", 48], ["sent", 112], ["trapp", 31], ["kvarter", 9], ["vals", 4], ["backe", 0, true]];
export function exempelhylla(skor: readonly Sko[]): Hyllsko[] {
  return exempeltal.flatMap(([handle, forut, paVag]) => {
    const sko = skor.find((s) => s.handle === handle);
    return sko ? [{ ...franButik(sko), id: `exempel-${handle}`, eu: 42, burna: [], forut, vardad: null, paVag: !!paVag, tillagd: "2026-11-01", svar: null }] : [];
  });
}

/** Var de olika sorterna går, för skor där vi inte har fått veta det. Ett eget foto säger inget om sorten, så där räknar vi bara med gatan. */
export const garPa: Record<Hyllform, Underlag[]> = { lag: ["gata", "kullersten", "inne"], hog: ["gata", "kullersten", "gras", "sno"], ballerina: ["gata", "inne"] };
/** Skon så som packningen räknar på den. */
export const tillResa = (s: Hyllsko) => ({ ...somPar(s), underlag: s.underlag.length ? s.underlag : s.form ? garPa[s.form] : ["gata"], sko: s });

export const somPar = (s: Hyllsko): Hyllpar => ({ ...s, forut: s.forut ?? 0 });
export type { Materialnyckel };

/** Gör fotot litet nog att spara i webbläsaren. Plats och tid ur kameran följer inte med. */
export async function krympFoto(fil: File, langsta = 900): Promise<string> {
  const b = await createImageBitmap(fil, { imageOrientation: "from-image" });
  const k = Math.min(1, langsta / Math.max(b.width, b.height));
  const c = document.createElement("canvas");
  c.width = Math.round(b.width * k);
  c.height = Math.round(b.height * k);
  c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height);
  b.close();
  return c.toDataURL("image/jpeg", 0.82);
}
