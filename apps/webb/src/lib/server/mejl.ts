import "server-only";

/** Mejl går via Resend. Avsändaren måste ligga på en domän som är godkänd där. */
export const harMejl = () => Boolean(process.env.RESEND_API_KEY && process.env.KARDUA_AVSANDARE);
export const kundmejl = () => process.env.KARDUA_KUNDMEJL ?? null;

const ren = (s: string) => s.replace(/[&<>"]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[x]!);

export interface Brev { rubrik: string; stycken: string[]; /** Rader med etikett och värde, som på ett kvitto. */ rader?: [string, string][]; knapp?: string; lank?: string; sist?: string; sprak: "sv" | "en" }

/** Samma brev två gånger: i ren text, och i html för den som vill ha det snyggt. Inga bilder och ingen spårning. */
export function brev({ rubrik, stycken, rader = [], knapp, lank, sist, sprak }: Brev): { text: string; html: string } {
  const hej = sprak === "sv" ? "Hej!" : "Hi!";
  const text = [hej, ...(rader.length ? [stycken[0]!, rader.map(([k, v]) => `${k}: ${v}`).join("\n"), ...stycken.slice(1)] : stycken), lank, sist, "Kardua"].filter(Boolean).join("\n\n");
  const p = (s: string, stil = "") => `<p style="margin:0 0 18px;${stil}">${ren(s)}</p>`;
  const tabell = rader.length ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 18px;border-collapse:collapse">${rader.map(([k, v]) => `<tr><td style="padding:4px 24px 4px 0;color:#4A5474;vertical-align:top">${ren(k)}</td><td style="padding:4px 0;font-weight:600">${ren(v)}</td></tr>`).join("")}</table>` : "";
  const html = `<!doctype html><html lang="${sprak}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${ren(rubrik)}</title></head><body style="margin:0;background:#F6F7F5;color:#050F33;font:17px/1.5 'Mona Sans',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td>`
    + `<p style="margin:0 0 40px;font-size:22px;font-weight:700;letter-spacing:-.02em;color:#2342E0">kardua</p><h1 style="margin:0 0 24px;font-size:32px;line-height:1.15;letter-spacing:-.02em">${ren(rubrik)}</h1>${p(stycken[0]!)}${tabell}${stycken.slice(1).map((s) => p(s)).join("")}`
    + `${knapp && lank ? `<p style="margin:28px 0 32px"><a href="${ren(lank)}" style="display:inline-block;padding:14px 24px;background:#2342E0;color:#ffffff;font-weight:600;text-decoration:none;border-radius:4px">${ren(knapp)}</a></p>` : ""}${sist ? p(sist, "font-size:15px;color:#4A5474") : ""}</td></tr></table></td></tr></table></body></html>`;
  return { text, html };
}

/** nekat: adressen duger inte, och det gör den inte nästa gång heller. fel: försök igen senare. */
export type Mejlsvar = "skickat" | "nekat" | "fel";
export async function skicka({ till, amne, text, html, svaraTill }: { till: string; amne: string; text: string; html?: string; svaraTill?: string }): Promise<Mejlsvar> {
  if (!harMejl()) return "fel";
  try {
    const svar = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.KARDUA_AVSANDARE, to: [till], subject: amne, text, ...(html ? { html } : {}), ...(svaraTill ? { reply_to: svaraTill } : {}) }),
    });
    if (svar.ok) return "skickat";
    const varfor = (await svar.text().catch(() => "")).slice(0, 300);
    /* Klagar Resend på avsändaren är det våra inställningar som är fel, inte kundens adress. */
    const nekat = (svar.status === 400 || svar.status === 422) && !/from|domain/i.test(varfor);
    console.error(`Mejl: Resend svarade ${svar.status}.`, nekat ? "Mottagarens adress duger inte." : varfor.replace(/\S+@\S+/g, "…"));
    return nekat ? "nekat" : "fel";
  } catch (e) {
    console.error("Mejl: Resend svarade inte.", e instanceof Error ? e.name : "");
    return "fel";
  }
}
