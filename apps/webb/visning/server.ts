import { exempelskor, latt } from "@kardua/shopify";
import { andraExempel, exempelkorg, laggExempel, raderAv, type Exempelrad } from "@/lib/exempelkorg";
import { enkeltRad, omHalsa } from "@/lib/rad";

/**
 * Det servern annars svarar. Visningen beter sig som sajten utan nycklar: exempelskor, stängd kassa,
 * ingen inloggning, ingen Studio och råd från vår egen sökning i stället för AI.
 */
const KORG = "kardua.visning.korg";
let minne: Exempelrad[] = [];
const las = (): Exempelrad[] => {
  try { return JSON.parse(localStorage.getItem(KORG) ?? "[]") as Exempelrad[]; } catch { return minne; }
};
const spara = (korg: ReturnType<typeof exempelkorg>) => {
  minne = raderAv(korg);
  try { localStorage.setItem(KORG, JSON.stringify(minne)); } catch { /* Korgen lever tills sidan stängs. */ }
  return json({ korg });
};
const json = (kropp: object, status = 200) => Response.json(kropp, { status });

async function svara(vag: string, init?: RequestInit): Promise<Response> {
  const metod = init?.method ?? "GET";
  const kropp = () => JSON.parse(String(init?.body ?? "{}")) as Record<string, never>;
  switch (vag.split("?")[0]) {
    case "/api/lage": return json({ ai: false, konto: false, studio: false, vader: false, bevaka: false });
    case "/api/skor/sv": case "/api/skor/en": return json({ skor: exempelskor.map(latt) });
    case "/api/korg": {
      if (metod === "GET") return json({ korg: exempelkorg(las()) });
      if (metod === "POST") { const korg = laggExempel(las(), kropp().variantId!, kropp().antal); return korg ? spara(korg) : json({ fel: "saknas" }, 404); }
      const { radId, antal, variantId } = kropp() as unknown as { radId: string; antal: number; variantId?: string };
      return spara(andraExempel(las(), radId, antal, variantId));
    }
    case "/api/kassa": return json({ fel: "stangd" }, 409);
    case "/api/fraga": {
      const form = init?.body as FormData;
      const text = String(form.get("text") ?? "").trim();
      if (omHalsa(text)) return json({ ai: false, typ: "vard", svar: null, skor: [] });
      if (form.has("foto")) return json({ fel: "stangd" }, 503);
      return json(enkeltRad(exempelskor, [...form.getAll("tidigare").map(String), text]));
    }
    case "/api/konto": return json({ oppet: false, inloggad: false });
    case "/api/konto/data": return json({ fel: "utloggad" }, 401);
    case "/api/studion": return metod === "GET" ? json({ oppen: false, miljoer: false, kvar: 0 }) : json({ fel: "stangd" }, 503);
    case "/api/vader": return json({ fel: "vader" }, 502);
    case "/api/angra": return json({ fel: "stangt", mejl: null }, 503);
    default: return json({ fel: "saknas" }, 404);
  }
}

export function startaServern() {
  const riktig = window.fetch.bind(window);
  window.fetch = async (vad, init) => (typeof vad === "string" && vad.startsWith("/api/") ? svara(vad, init) : riktig(vad, init));
}
