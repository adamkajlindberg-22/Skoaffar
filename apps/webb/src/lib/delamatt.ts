import { matfel, tolkaBredd, tolkaMatt, type Fotpar } from "@kardua/passform";

/** Måtten ligger efter # i länken. Den delen av en adress skickas aldrig till någon server. */
export interface DeladeMatt { namn: string; par: Fotpar }

export function skrivMatt({ namn, par }: DeladeMatt): string {
  const p = new URLSearchParams({ v: String(par.vanster.langd), h: String(par.hoger.langd) });
  if (par.vanster.bredd) p.set("vb", String(par.vanster.bredd));
  if (par.hoger.bredd) p.set("hb", String(par.hoger.bredd));
  if (par.metod === "sko") p.set("m", "sko");
  if (namn) p.set("n", namn.slice(0, 40));
  return p.toString();
}

/** Läser en länk någon har skickat. Allt kontrolleras, för vem som helst kan ha skrivit den. */
export function lasMatt(p: Pick<URLSearchParams, "get"> | null): DeladeMatt | null {
  const v = tolkaMatt(p?.get("v") ?? "");
  const h = tolkaMatt(p?.get("h") ?? "");
  if (!v.ok || !h.ok || Math.abs(v.mm - h.mm) > 15) return null;
  const bredd = (s: string) => { const b = tolkaBredd(p?.get(s) ?? ""); return b.ok && b.mm ? { bredd: b.mm } : {}; };
  const metod = p?.get("m") === "sko" ? "sko" : "linjal";
  const namn = (p?.get("n") ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40);
  return { namn, par: { vanster: { langd: v.mm, fel: matfel[metod], ...bredd("vb") }, hoger: { langd: h.mm, fel: matfel[metod], ...bredd("hb") }, metod } };
}
