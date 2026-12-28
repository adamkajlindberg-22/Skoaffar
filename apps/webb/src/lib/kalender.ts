/** En heldag i kundens egen kalender. Filen öppnas av kalendern i iPhone, Android, Mac och Windows, utan konto och utan server. */
interface Dag { /** ÅÅÅÅ-MM-DD */ dag: string; titel: string; text: string; /** Så många dagar före påminner kalendern, klockan nio. */ fore: number; id: string }

const rent = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
/** Ingen rad får vara längre än 75 byte. Fortsättningen börjar med ett mellanslag. */
function vik(rad: string): string {
  const ut: string[] = [];
  let nu = "";
  let langd = 0;
  for (const tecken of rad) {
    const byte = new TextEncoder().encode(tecken).length;
    if (langd + byte > 74) { ut.push(nu); nu = " "; langd = 1; }
    nu += tecken;
    langd += byte;
  }
  return [...ut, nu].join("\r\n");
}

export function kalenderfil({ dag, titel, text, fore, id }: Dag, nu = new Date()): string {
  const kort = (d: string) => d.replaceAll("-", "");
  const nasta = new Date(Date.parse(`${dag}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kardua//Skohyllan//SV", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:${id}@kardua`, `DTSTAMP:${nu.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART;VALUE=DATE:${kort(dag)}`, `DTEND;VALUE=DATE:${kort(nasta)}`, `SUMMARY:${rent(titel)}`, `DESCRIPTION:${rent(text)}`, "TRANSP:TRANSPARENT",
    /* Räknat bakåt från midnatt: tre dagar före klockan nio är två dagar och femton timmar. */
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${rent(titel)}`, `TRIGGER:${fore > 0 ? `-P${fore - 1}DT15H` : "PT9H"}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(vik).join("\r\n");
}
