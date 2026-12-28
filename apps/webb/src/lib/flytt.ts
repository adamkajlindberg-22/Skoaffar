import { lasFlytt as las, skrivFlytt as skriv } from "@kardua/passform";
import type { Kund } from "./kund";

async function genom(data: Uint8Array<ArrayBuffer>, strom: CompressionStream | DecompressionStream, hogst = Infinity): Promise<Uint8Array> {
  const lasare = new Blob([data]).stream().pipeThrough(strom).getReader();
  const delar: Uint8Array[] = [];
  let langd = 0;
  for (;;) {
    const { done, value } = await lasare.read();
    if (done) break;
    langd += value.length;
    if (langd > hogst) { await lasare.cancel(); throw new Error("för stor"); }
    delar.push(value);
  }
  const allt = new Uint8Array(langd);
  let i = 0;
  for (const d of delar) { allt.set(d, i); i += d.length; }
  return allt;
}

/* Formatet delas med appen och ligger i @kardua/passform. Här står bara hur webbläsaren packar. */
export const skrivFlytt = (k: Kund): Promise<string> => skriv(k, typeof CompressionStream === "undefined" ? undefined : (d) => genom(d, new CompressionStream("deflate-raw")));
export const lasFlytt = (text: string | null): Promise<Kund | null> => las(text, (d, hogst) => genom(d, new DecompressionStream("deflate-raw"), hogst));
