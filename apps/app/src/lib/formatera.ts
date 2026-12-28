/**
 * Läser samma textformat som sajten: {namn}, {antal, plural, =0 {…} one {# …} other {# …}} och {svar, select, ja {…} other {…}}.
 * Egen liten tolk, eftersom Hermes på iPhone inte har alla delar av Intl som de färdiga biblioteken kräver.
 */
export type Varden = Record<string, string | number>;

/** Svenska och engelska böjer likadant: ett är ental, allt annat flertal. */
const form = (n: number) => (n === 1 ? "one" : "other");

/** Platsen för klammern som stänger den som öppnas vid `fran`. */
function slutklammer(text: string, fran: number): number {
  let djup = 0;
  for (let i = fran; i < text.length; i++) {
    if (text[i] === "{") djup++;
    else if (text[i] === "}" && --djup === 0) return i;
  }
  return -1;
}

function grenar(text: string): Record<string, string> {
  const ut: Record<string, string> = {};
  let i = 0;
  while (i < text.length) {
    const start = text.indexOf("{", i);
    if (start < 0) break;
    const slut = slutklammer(text, start);
    if (slut < 0) break;
    ut[text.slice(i, start).trim()] = text.slice(start + 1, slut);
    i = slut + 1;
  }
  return ut;
}

/** `tal` skriver siffrorna så som språket vill ha dem, 42,5 eller 42.5. */
export function formatera(text: string, varden: Varden = {}, tal: (n: number) => string = String): string {
  let ut = "";
  let i = 0;
  while (i < text.length) {
    const start = text.indexOf("{", i);
    if (start < 0) return ut + text.slice(i);
    const slut = slutklammer(text, start);
    if (slut < 0) return ut + text.slice(i);
    ut += text.slice(i, start);
    const inre = text.slice(start + 1, slut);
    const [namn = "", typ, ...rest] = inre.split(",");
    const varde = varden[namn.trim()];
    if (typ?.trim() === "plural") {
      const n = Number(varde ?? 0);
      const val = grenar(rest.join(","));
      ut += formatera((val[`=${n}`] ?? val[form(n)] ?? val.other ?? "").replace(/#/g, tal(n)), varden, tal);
    } else if (typ?.trim() === "select") {
      const val = grenar(rest.join(","));
      ut += formatera(val[String(varde)] ?? val.other ?? "", varden, tal);
    } else ut += typeof varde === "number" ? tal(varde) : (varde ?? "");
    i = slut + 1;
  }
  return ut;
}
