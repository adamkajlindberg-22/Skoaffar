"use client";

/** Sparar en fil på kundens enhet. */
export async function sparaFil(fil: Blob, namn: string): Promise<void> {
  const url = URL.createObjectURL(fil);
  Object.assign(document.createElement("a"), { href: url, download: namn }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
