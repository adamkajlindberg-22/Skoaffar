import "server-only";
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "node:crypto";

/** Serverns egen hemlighet. Utan den går det inte att logga in, och det säger sidan. */
export const harHemlighet = () => (process.env.KARDUA_HEMLIGHET ?? "").length >= 32;

function nyckel(syfte: string): Buffer {
  const h = process.env.KARDUA_HEMLIGHET ?? "";
  if (h.length < 32) {
    if (process.env.NODE_ENV === "production") throw new Error("KARDUA_HEMLIGHET saknas eller är kortare än 32 tecken");
    return Buffer.from(hkdfSync("sha256", "bara-for-utveckling", "kardua", syfte, 32));
  }
  return Buffer.from(hkdfSync("sha256", h, "kardua", syfte, 32));
}

/** Krypterar det som läggs i en kaka, så att varken webbläsare eller tillägg kan läsa eller ändra det. */
export function kryptera(varde: unknown, syfte: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", nyckel(syfte), iv);
  const text = Buffer.concat([c.update(JSON.stringify(varde), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), text]).toString("base64url");
}

export function dekryptera(text: string | undefined, syfte: string): unknown {
  if (!text) return null;
  try {
    const b = Buffer.from(text, "base64url");
    const d = createDecipheriv("aes-256-gcm", nyckel(syfte), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"));
  } catch {
    return null;
  }
}

export const stampel = (text: string, syfte: string) => createHmac("sha256", nyckel(syfte)).update(text).digest("base64url").slice(0, 32);
export const slump = (n = 32) => randomBytes(n).toString("base64url");
