"use client";

interface Kort { namn: string; mm: number; rad: string; text: string }

const B = 2160;
const H = 2700;

/** Fotpasset som bild: fotot av måttbandet, och måttet stort under. Ritas i webbläsaren. */
export async function ritaFotkort({ namn, mm, rad, text }: Kort): Promise<Blob | null> {
  const foto = new Image();
  foto.src = "/bilder/fotpass.webp";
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
  g.drawImage(foto, Math.min(foto.naturalWidth - kb, Math.max(0, foto.naturalWidth * 0.62 - kb / 2)), Math.min(foto.naturalHeight - kh, Math.max(0, foto.naturalHeight * 0.4 - kh / 2)), kb, kh, 0, 0, B, fh);
  g.fillStyle = kalk;
  g.textBaseline = "alphabetic";
  const skriv = (t: string, x: number, y: number, storlek: number, vikt: number) => {
    g.font = `${vikt} ${storlek}px ${familj}`;
    /* Långa namn krymper i stället för att klippas. */
    const bredd = g.measureText(t).width;
    if (bredd > B - 2 * x) g.font = `${vikt} ${Math.floor((storlek * (B - 2 * x)) / bredd)}px ${familj}`;
    g.fillText(t, x, y);
  };
  skriv(namn, 140, 1720, 88, 580);
  skriv(`${mm} mm`, 130, 2110, 400, 640);
  skriv(rad, 140, 2300, 88, 520);
  if (text) skriv(text, 140, 2420, 64, 430);
  skriv("kardua", 140, 2600, 84, 640);
  return new Promise((klar) => c.toBlob(klar, "image/jpeg", 0.92));
}
