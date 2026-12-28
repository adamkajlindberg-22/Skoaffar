import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { miljoer } from "../src/lib/miljoer";
import { ton } from "../src/lib/ton";
import { toner } from "../src/lib/toner.gen";

const filer = new Set(readdirSync(new URL("../public/bilder/", import.meta.url)));

describe("fotonas toner", () => {
  it("varje ton hör till ett foto som finns, och varje miljö har en ton", () => {
    for (const n of Object.keys(toner)) expect(filer.has(`${n}.webp`), n).toBe(true);
    for (const [n, m] of Object.entries(miljoer)) expect(ton(`/bilder/${(m as { fil?: string }).fil ?? n}.webp`), n).toBeTruthy();
    for (const n of ["omvag", "omvag-par", "alle", "matcha-1", "skovagg"]) expect(ton(`/bilder/${n}.webp`), `${n}: kör npm run toner`).toBeTruthy();
  });
  it("friställda bilder och leverantörernas bilder får ingen", () => {
    expect(ton("/bilder/omvag-fri.webp")).toBeUndefined();
    expect(ton("https://cdn.shopify.com/s/files/1/a.webp")).toBeUndefined();
  });
});
