/** Öppnar telefonens delningsruta. På dator kopieras länken i stället. Säger null när telefonen tar över. */
export async function dela(d: { title: string; text: string; url: string }): Promise<"kopierad" | "fel" | null> {
  if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share(d).catch(() => {}); return null; }
  try { await navigator.clipboard.writeText(d.url); return "kopierad"; } catch { return "fel"; }
}
