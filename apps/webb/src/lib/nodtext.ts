/** Texterna på nödsidan. De ligger för sig, så att inte hela språkfilen följer med till varje kund. Testet ser till att de är samma som i paket/texter. */
export const nodtext = {
  sv: { trassel: "Nu blev det trassel.", trasselText: "Sidan gick inte att visa. Dina sparade mått och skor finns kvar.", forsokIgen: "Försök igen" },
  en: { trassel: "This got tangled.", trasselText: "The page could not be shown. Your saved measurements and shoes are still there.", forsokIgen: "Try again" },
};

const NYCKEL = "kardua.omladdad";
/** Saknas en fil har vi oftast precis lagt upp något nytt. Då hjälper det att ladda om, men bara en gång i minuten. */
export function laddaOm(fel: unknown): boolean {
  if (!(fel instanceof Error) || !/chunk|dynamically imported module|importing a module/i.test(`${fel.name} ${fel.message}`)) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(NYCKEL) ?? 0) < 60_000) return false;
    sessionStorage.setItem(NYCKEL, String(Date.now()));
  } catch { return false; }
  location.reload();
  return true;
}
