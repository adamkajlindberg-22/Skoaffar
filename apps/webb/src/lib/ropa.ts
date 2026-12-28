/* En knapp på ett ställe öppnar en ruta på ett annat. På en långsam telefon kan knappen vakna före rutan. Då väntar ropet tills rutan hör. */
type Rop = "kardua:sok" | "kardua:golvet";

/** Ett rop som är äldre än så här har kunden redan gett upp. Då är det fel att plötsligt öppna något. */
const GILTIGT = 10_000;
const vantar = new Map<Rop, number>();

export function ropa(namn: Rop) {
  /* Den som hör säger ifrån med preventDefault, och då blir svaret false. */
  if (window.dispatchEvent(new CustomEvent(namn, { cancelable: true }))) vantar.set(namn, Date.now());
}

export function horRop(namn: Rop, gor: () => void): () => void {
  const f = (e: Event) => { e.preventDefault(); gor(); };
  window.addEventListener(namn, f);
  const sedan = vantar.get(namn);
  vantar.delete(namn);
  if (sedan !== undefined && Date.now() - sedan < GILTIGT) gor();
  return () => window.removeEventListener(namn, f);
}
