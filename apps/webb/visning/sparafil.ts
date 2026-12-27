import { sparaFil as laddaNer } from "../src/lib/sparafil";

interface Claude { use: (namn: "downloads") => Promise<{ save: (f: { filename: string; data: Blob }) => Promise<unknown> } | null> }

/** På claude.ai får sidan inte ladda ner filer själv. Där ber den visaren, som frågar kunden. */
export async function sparaFil(fil: Blob, namn: string): Promise<void> {
  const { claude } = window as Window & { claude?: Claude };
  if (!claude) return laddaNer(fil, namn);
  const ner = await claude.use("downloads");
  await ner?.save({ filename: namn, data: fil }).catch(() => {});
}
