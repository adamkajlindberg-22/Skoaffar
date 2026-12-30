import "server-only";
import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * EU:s gemensamma meddelande om reklamationsrätten (förordning 2025/1960). Bilden är EU-kommissionens och får inte ritas om,
 * så den läggs in som den är i public/juridik. Finns den inte visas bara vår egen text, och startkontrollen säger till.
 */
export function lagtavla(sprak: string): string | null {
  const v = `/juridik/reklamation-${sprak === "en" ? "en" : "sv"}.svg`;
  return existsSync(join(process.cwd(), "public", v)) ? v : null;
}
