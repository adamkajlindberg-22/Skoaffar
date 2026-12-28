"use client";

interface Kort { foto: string; /** Punkten i fotot som ska synas, i andelar. */ x: number; y: number; topp: string; stort: string; rader: string[] }

const B = 2160;
const H = 2700;

/** En bild att spara eller dela: ett foto, och en siffra stort under. Fotpasset och Ditt skoår. Ritas i webbläsaren. */
export async function ritaFotkort({ foto: src, x, y, topp, stort, rader }: Kort): Promise<Blob | null> {
  const foto = new Image();
  /* Leverantörernas bilder ligger på en annan adress. Utan det här går duken inte att spara. */
  if (/^https?:/.test(src)) foto.crossOrigin = "anonymous";
  foto.src = src;
  await Promise.all([foto.decode(), document.fonts.ready]);
  const stil = getComputedStyle(document.documentElement);
  const natt = stil.getPropertyValue("--natt").trim() || "#050F33";
  const kalk = stil.getPropertyValue("--kalk").trim() || "#F6F7F5";
  const familj = getComputedStyle(document.body).fontFamily;
  const c = document.createElement("canvas");
  c.width = B;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = natt;
  g.fillRect(0, 0, B, H);
  const fh = 1500;
  const s = Math.max(B / foto.naturalWidth, fh / foto.naturalHeight);
  const kb = B / s;
  const kh = fh / s;
  g.drawImage(foto, Math.min(foto.naturalWidth - kb, Math.max(0, foto.naturalWidth * x - kb / 2)), Math.min(foto.naturalHeight - kh, Math.max(0, foto.naturalHeight * y - kh / 2)), kb, kh, 0, 0, B, fh);
  g.fillStyle = kalk;
  g.textBaseline = "alphabetic";
  const skriv = (t: string, vx: number, vy: number, storlek: number, vikt: number) => {
    g.font = `${vikt} ${storlek}px ${familj}`;
    /* Långa namn krymper i stället för att klippas. */
    const bredd = g.measureText(t).width;
    if (bredd > B - 2 * vx) g.font = `${vikt} ${Math.floor((storlek * (B - 2 * vx)) / bredd)}px ${familj}`;
    g.fillText(t, vx, vy);
  };
  skriv(topp, 140, 1720, 88, 580);
  skriv(stort, 130, 2110, 400, 640);
  rader.slice(0, 2).forEach((r, i) => skriv(r, 140, 2300 + i * 120, i ? 64 : 88, i ? 430 : 520));
  skriv("kardua", 140, 2600, 84, 640);
  return new Promise((klar) => c.toBlob(klar, "image/jpeg", 0.92));
}
