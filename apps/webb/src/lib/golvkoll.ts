/** Hur kan den här enheten visa skon i rummet? Räknas ut utan att hämta 3D-koden. */
export type Golvsatt = "iphone" | "android" | "dator" | "inget";

const lankAr = () => { try { return document.createElement("a").relList.supports("ar"); } catch { return false; } };

export async function golvsatt(): Promise<Golvsatt> {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  /* Andra webbläsare på iPhone kan öppna kameran men säger det inte själva. */
  if (ios && (lankAr() || /CriOS|EdgiOS|FxiOS|GSA|DuckDuckGo/.test(ua))) return "iphone";
  const rum = await navigator.xr?.isSessionSupported("immersive-ar").catch(() => false);
  if (rum) return "android";
  return !ios && !/Android/.test(ua) && matchMedia("(pointer: fine)").matches ? "dator" : "inget";
}
