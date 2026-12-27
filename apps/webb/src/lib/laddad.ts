/** Kör när sidan och dess bilder är på plats, så att filmerna aldrig tar plats i kön före det man ser. Ger en funktion som avbryter. */
export function narLaddad(gor: () => void): () => void {
  if (document.readyState === "complete") { gor(); return () => {}; }
  addEventListener("load", gor, { once: true });
  return () => removeEventListener("load", gor);
}
