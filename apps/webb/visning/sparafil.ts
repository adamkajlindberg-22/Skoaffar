interface Claude { use: (namn: "downloads") => Promise<{ save: (f: { filename: string; data: Blob }) => Promise<unknown> } | null> }

/** Visningen får inte ladda ner filer själv. Den ber visaren, som frågar kunden. */
export async function sparaFil(fil: Blob, namn: string): Promise<void> {
  const ner = await (window as Window & { claude?: Claude }).claude?.use("downloads");
  await ner?.save({ filename: namn, data: fil }).catch(() => {});
}
