import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/* Varje sida skickar bara de texter den behöver. Glöms en grupp visas nyckeln, till exempel "vader.torrt", för kunden.
   Här följs sidans importer, och varje grupp som används måste finnas med. */
const rot = resolve(__dirname, "../src");
const las = (f: string) => readFileSync(f, "utf8");
const gemensamma = [...las(join(rot, "komponenter/Texter.tsx")).match(/gemensamma: Del\[\] = \[(.*?)\]/)![1]!.matchAll(/"(\w+)"/g)].map((m) => m[1]!);
const grupper = new Set(Object.keys(JSON.parse(las(resolve(__dirname, "../../../paket/texter/sv.json"))) as object));

function hitta(fran: string, vag: string): string | null {
  const bas = vag.startsWith("@/") ? join(rot, vag.slice(2)) : vag.startsWith(".") ? resolve(dirname(fran), vag) : null;
  if (!bas) return null;
  return [`${bas}.tsx`, `${bas}.ts`, join(bas, "index.tsx"), join(bas, "index.ts")].find((f) => existsSync(f)) ?? null;
}
/** Grupperna en fil och allt den importerar läser i webbläsaren. */
function anvander(fil: string, klient = false, sedda = new Set<string>()): Map<string, string> {
  const ut = new Map<string, string>();
  const text = las(fil);
  /* Det som ritas på servern har alla texter. Först vid "use client" räknas grupperna. */
  const har = klient || text.startsWith('"use client"');
  if (sedda.has(fil + har)) return ut;
  sedda.add(fil + har);
  const namn = fil.slice(rot.length + 1);
  if (har) for (const m of text.matchAll(/useTranslations\("(\w+)/g)) ut.set(m[1]!, namn);
  if (har && /useTranslations\(\)/.test(text)) for (const m of text.matchAll(/["`](\w+)\.[\w$]/g)) if (grupper.has(m[1]!)) ut.set(m[1]!, namn);
  for (const m of text.matchAll(/^import (?!type )[^;]*?from "([^"]+)"|import\("([^"]+)"\)/gm)) {
    const nasta = hitta(fil, (m[1] ?? m[2])!);
    if (nasta) for (const [g, f] of anvander(nasta, har, sedda)) ut.set(g, f);
  }
  return ut;
}
const sidor = (mapp: string): string[] => readdirSync(mapp).flatMap((n) => { const f = join(mapp, n); return statSync(f).isDirectory() ? sidor(f) : n === "page.tsx" ? [f] : []; });

describe("varje sida har sina texter", () => {
  it("menyn, sökrutan och varukorgen klarar sig med de gemensamma", () => {
    expect([...anvander(join(rot, "app/[locale]/layout.tsx"))].filter(([g]) => !gemensamma.includes(g)).map(([g, f]) => `${g} saknas, används i ${f}`)).toEqual([]);
  });
  for (const fil of sidor(join(rot, "app/[locale]"))) {
    const med = las(fil).match(/<Texter namn=\{\[(.*?)\]\}/);
    if (!med) continue;
    it(fil.slice(join(rot, "app/[locale]").length + 1), () => {
      const finns = new Set([...gemensamma, ...[...med[1]!.matchAll(/"(\w+)"/g)].map((m) => m[1]!)]);
      expect([...anvander(fil)].filter(([g]) => !finns.has(g)).map(([g, f]) => `${g} saknas, används i ${f}`)).toEqual([]);
    });
  }
});
