import { exempelskor } from "@kardua/shopify";
import { expect, it } from "vitest";
import { iBredd } from "@/lib/bildbredd";

it("ber Shopify om en bild i rutans storlek, i fasta steg", () => {
  const url = "https://cdn.shopify.com/s/files/1/sko.jpg";
  expect(iBredd(`${url}?v=3`, 348)).toBe(`${url}?v=3&width=480`);
  expect([80, 720, 1290, 4000].map((b) => iBredd(url, b))).toEqual([240, 720, 1440, 1440].map((b) => `${url}?width=${b}`));
});
it("rör inte andra adresser, och inte en bredd som redan står där", () => {
  for (const url of ["https://kardua.se/bilder/omvag.webp", "https://cdn.shopify.com/sko.jpg?width=600"]) expect(iBredd(url, 300)).toBe(url);
});
it("har en liten kopia av varje skobild, så att raderna inte packar upp de stora", async () => {
  /* Appen har inga typer för Node, och behöver dem bara här. */
  const { existsSync, readFileSync } = await import("node:fs" as string);
  const kod = readFileSync(new URL("../src/lib/bilder.ts", import.meta.url), "utf8");
  for (const { bilder } of exempelskor) {
    for (const { src } of bilder.nara) {
      const nara = src.replace("/bilder/", "").replace(".webp", "");
      expect(kod, nara).toContain(`"${nara}": require(`);
      expect(existsSync(new URL(`../assets/bilder/${nara}.webp`, import.meta.url)), nara).toBe(true);
    }
    const namn = `${bilder.kort.replace("/bilder/", "").replace(".webp", "")}-liten`;
    expect(kod, namn).toContain(`"${namn}"`);
    expect(existsSync(new URL(`../assets/bilder/${namn}.webp`, import.meta.url)), namn).toBe(true);
  }
});
