import type { CSSProperties } from "react";
import { toner } from "./toner.gen";

/** Fotots egna färger, uppe och nere, så att platsen aldrig är en grå ruta medan det hämtas. Leverantörernas bilder känner vi inte till. */
export function ton(src: unknown): CSSProperties | undefined {
  const t = typeof src === "string" ? toner[src.match(/^\/bilder\/([\w-]+)\.webp$/)?.[1] ?? ""] : undefined;
  return t ? { backgroundImage: `linear-gradient(#${t.slice(0, 6)}, #${t.slice(6)})` } : undefined;
}
