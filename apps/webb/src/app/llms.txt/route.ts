import { getPathname } from "@/i18n/navigation";
import { guidenamn, innehall } from "@/innehall";
import { allaSkor } from "@/lib/butik";

export const revalidate = 3600;

/** En kort beskrivning för AI-assistenter, med innermått för varje sko där leverantören har lämnat det. */
export async function GET() {
  const bas = process.env.KARDUA_ADRESS ?? "";
  const skor = (await allaSkor("sv")).filter((s) => !s.exempel);
  const { guider } = innehall("sv");
  const text = [
    "# Kardua", "",
    "> Svensk skobutik på nätet med tio sorter: sneakers, stövlar, kängor, loafers, finskor, ballerinor, pumps, löpskor, sandaler och tofflor. Kunden mäter fötterna en gång och ser hur varje sko sitter, i millimeter, innan köp.", "",
    "Europeisk storlek är två tredjedels centimeter. Skons innermått kommer från leverantören eller från vår egen mätning. Saknas det står det på produktsidan.", "",
    "## Verktyg", "",
    `- [Hjälp mig välja](${bas}/sv/hjalp-mig-valja): fyra frågor om vart man ska, kläderna, fötterna och priset, och sedan ett par med skälen`,
    `- [Fotpasset](${bas}/sv/fotpasset): mät fötterna och få rätt storlek per skotyp`,
    `- [Skoröntgen](${bas}/sv/skorontgen): se hur en sko sitter på en fot med ett visst mått`,
    `- [Studion](${bas}/sv/studion): ställ en sko i ett eget foto, utan att fotot lämnar webbläsaren`,
    `- [Matcha](${bas}/sv/matcha): välj färgen på byxorna eller kostymen och se vilka skor som går till`,
    `- [Jämför](${bas}/sv/jamfor): två skor i samma skala, med innermått`,
    `- [Alla verktyg](${bas}/sv/verktyg)`, "",
    "## Guider", "",
    ...guidenamn.map((g) => `- [${guider[g].titel}](${bas}${getPathname({ locale: "sv", href: { pathname: "/guider/[guide]", params: { guide: g } } })}): ${guider[g].beskrivning}`), "",
    "## Skor", "",
    ...(skor.length ? skor.map((s) => {
      const matt = s.storlekar.flatMap((x) => (x.matt ? [`${x.eu} är ${x.matt.inreLangd} mm`] : []));
      return `- [${s.namn}, ${s.rubrik.sv}](${bas}${getPathname({ locale: "sv", href: { pathname: "/skor/[kategori]/[sko]", params: { kategori: s.kategori, sko: s.handle } } })}): ${s.pris.belopp} ${s.pris.valuta}. ${matt.length ? `Innermått: ${matt.join(", ")}.` : "Innermått saknas."}`;
    }) : ["Butiken har inte öppnat. Skorna som visas på sajten är exempel och går inte att köpa."]), "",
  ].join("\n");
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
