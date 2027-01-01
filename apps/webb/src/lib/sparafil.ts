"use client";

/** Sparar en fil på kundens enhet. */
export async function sparaFil(fil: Blob, namn: string): Promise<void> {
  const url = URL.createObjectURL(fil);
  Object.assign(document.createElement("a"), { href: url, download: namn }).click();
  /* Safari frågar först om filen ska hämtas. Den måste finnas kvar medan kunden svarar. */
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
