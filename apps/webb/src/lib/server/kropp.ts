import "server-only";

/** Läser det som skickas in, men aldrig mer än max byte. Längden i huvudet går att ljuga om, så vi räknar själva. "stor" när det är för mycket. */
export async function lasKropp(req: Request, max: number): Promise<Buffer | "stor"> {
  if (Number(req.headers.get("content-length") ?? 0) > max) return "stor";
  const lasare = req.body?.getReader();
  const delar: Uint8Array[] = [];
  let antal = 0;
  while (lasare) {
    const { done, value } = await lasare.read();
    if (done) break;
    antal += value.length;
    if (antal > max) { await lasare.cancel().catch(() => {}); return "stor"; }
    delar.push(value);
  }
  return Buffer.concat(delar);
}

/** JSON ur en begäran. null när den är för stor eller inte går att läsa. */
export async function lasJson(req: Request, max = 20_000): Promise<unknown> {
  const kropp = await lasKropp(req, max);
  if (kropp === "stor") return null;
  try { return JSON.parse(kropp.toString("utf8")) as unknown; } catch { return null; }
}

/** Ett formulär med foto. */
export async function lasForm(req: Request, max: number): Promise<FormData | "stor" | null> {
  const kropp = await lasKropp(req, max);
  if (kropp === "stor") return "stor";
  return new Response(new Uint8Array(kropp), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData().catch(() => null);
}
