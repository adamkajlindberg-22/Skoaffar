import "server-only";
import sharp from "sharp";

export const MAX_FOTO = 12 * 1024 * 1024;

/**
 * Läser ett uppladdat foto och ritar om det. Då försvinner plats, tid och kameramodell,
 * och en fil som bara utger sig för att vara en bild faller bort.
 */
export async function rensaFoto(fil: Blob, langsta = 1600): Promise<Buffer | null> {
  if (fil.size === 0 || fil.size > MAX_FOTO) return null;
  try {
    const bild = sharp(Buffer.from(await fil.arrayBuffer()), { limitInputPixels: 60_000_000, failOn: "error" });
    const { width, height, format } = await bild.metadata();
    if (!format || !["jpeg", "png", "webp", "heif"].includes(format) || Math.min(width, height) < 256) return null;
    return await bild.rotate().resize(langsta, langsta, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#fff" }).jpeg({ quality: 90 }).toBuffer();
  } catch {
    return null;
  }
}

export const somData = (b: Buffer, typ = "image/jpeg") => `data:${typ};base64,${b.toString("base64")}`;

/** Hämtar en av våra egna bilder eller en ur Shopify. Andra adresser hämtas aldrig. */
export async function hamtaBild(adress: string, sajt: string): Promise<string> {
  const url = new URL(adress, sajt);
  if (url.origin !== new URL(sajt).origin && url.hostname !== "cdn.shopify.com") throw new Error("Okänd bildadress");
  const svar = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!svar.ok) throw new Error(`Bilden svarade ${svar.status}`);
  const bild = await sharp(Buffer.from(await svar.arrayBuffer())).resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 92 }).toBuffer();
  return somData(bild);
}
