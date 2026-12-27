import "server-only";

/** Mejl går via Resend. Avsändaren måste ligga på en domän som är godkänd där. */
export const harMejl = () => Boolean(process.env.RESEND_API_KEY && process.env.KARDUA_AVSANDARE);
export const kundmejl = () => process.env.KARDUA_KUNDMEJL ?? null;

export async function skicka({ till, amne, text, svaraTill }: { till: string; amne: string; text: string; svaraTill?: string }): Promise<boolean> {
  if (!harMejl()) return false;
  try {
    const svar = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.KARDUA_AVSANDARE, to: [till], subject: amne, text, ...(svaraTill ? { reply_to: svaraTill } : {}) }),
    });
    return svar.ok;
  } catch {
    return false;
  }
}
