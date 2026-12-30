import { expect, test } from "@playwright/test";

/* Läser varje sida i kartan, på båda språken, och letar efter det en kund eller en sökmotor skulle snubbla på. */
const ren = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|\s+/g, " ");
const luckor = { undefined: /\bundefined\b/, NaN: /\bNaN\b/, null: /\bnull\b/, objekt: /\[object/, exempelsko: /exempelsko|exempelbutik|example sho/i, klamrar: /\{[a-z]+[,}]/i };

test("varje sida är hel, har en egen adress och leder bara till sidor som finns", async ({ request, baseURL }) => {
  test.skip(test.info().project.name !== "dator", "samma sidor på telefonen");
  test.setTimeout(150_000);
  const karta = (await (await request.get("/sitemap.xml")).text()).match(/<loc>[^<]+/g)!.map((x) => new URL(x.slice(5)).pathname);
  expect(karta.length).toBeGreaterThan(550);
  expect(new Set(karta).size).toBe(karta.length);
  const fel: string[] = [], lankar = new Map<string, string>(), titlar = new Map<string, string>(), ko = [...karta];
  const lasare = (ko: string[], las: (v: string) => Promise<void>) => Promise.all(Array.from({ length: 6 }, async () => { for (let v; (v = ko.pop()); ) await las(v); }));
  await lasare(ko, async (v) => {
    const r = await request.get(v, { maxRedirects: 0 }), h = await r.text();
    if (r.status() !== 200) return void fel.push(`${r.status()} ${v}`);
    const text = ren(h);
    for (const [namn, re] of Object.entries(luckor)) { const m = text.match(re); if (m) fel.push(`${namn} ${v}: ${text.slice(Math.max(0, m.index! - 40), m.index! + 60)}`); }
    const titel = h.match(/<title>([^<]*)/)?.[1] ?? "", beskrivning = h.match(/name="description" content="([^"]*)/)?.[1] ?? "";
    if (!titel || titel.replace(/&\w+;/g, "&").length > 75) fel.push(`titeln på ${v}: ${titel}`);
    if (!beskrivning || beskrivning.replace(/&#?\w+;/g, "&").length > 160) fel.push(`beskrivningen på ${v}: ${beskrivning.length} tecken`);
    if (h.match(/rel="canonical" href="([^"]*)/)?.[1] !== `${baseURL}${v}`) fel.push(`adressen på ${v}: ${h.match(/rel="canonical" href="([^"]*)/)?.[1]}`);
    if (h.match(/<h1/g)?.length !== 1) fel.push(`${h.match(/<h1/g)?.length ?? 0} huvudrubriker på ${v}`);
    if (/<img(?![^>]*\balt=)[^>]*>/.test(h)) fel.push(`bild utan text på ${v}`);
    for (const m of h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) if (/null|undefined|NaN/.test(JSON.stringify(JSON.parse(m[1]!)))) fel.push(`uppgifterna till sökmotorn på ${v}`);
    for (const m of h.matchAll(/href="(\/(?:sv|en)[^"#?]*)/g)) lankar.set(m[1]!, v);
    titlar.set(v, titel);
  });
  await lasare([...lankar.keys()].filter((l) => !karta.includes(l)), async (l) => { const r = await request.get(l, { maxRedirects: 0 }); if (r.status() !== 200) fel.push(`länken ${l} på ${lankar.get(l)}: ${r.status()}`); });
  expect(fel.slice(0, 12)).toEqual([]);
});
