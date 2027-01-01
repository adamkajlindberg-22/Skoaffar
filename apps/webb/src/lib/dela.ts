/** Kunden stängde delningsrutan själv. Allt annat betyder att telefonen sa nej, och då ska något annat hända i stället. */
const stangde = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

/** Delar en bild. Safari tillåter det bara en kort stund efter trycket. Svarar false när det inte gick, så att bilden kan sparas i stället. */
export async function delaFil(fil: File, text?: string): Promise<boolean> {
  if (!navigator.canShare?.({ files: [fil] })) return false;
  try { await navigator.share({ files: [fil], ...(text && { text }) }); return true; } catch (e) { return stangde(e); }
}

/** Öppnar telefonens delningsruta. På dator kopieras länken i stället. Säger null när telefonen tar över. */
export async function dela(d: { title: string; text: string; url: string }): Promise<"kopierad" | "fel" | null> {
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    try { await navigator.share(d); return null; } catch (e) { if (stangde(e)) return null; }
  }
  try { await navigator.clipboard.writeText(d.url); return "kopierad"; } catch { return "fel"; }
}
