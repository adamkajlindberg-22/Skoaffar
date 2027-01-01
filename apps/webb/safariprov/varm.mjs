/** Hämtar bilderna på sidorna som provet öppnar, i de bredder en iPhone frågar efter, så att servern redan har dem. */
import { readFileSync } from "node:fs";

const [hem, ...prov] = process.argv.slice(2);
const sidor = [...new Set(prov.flatMap((f) => {
  const text = readFileSync(f, "utf8");
  return [...[...text.matchAll(/localhost:3101([^\s"]*)/g)].map((m) => m[1]), ...[...text.matchAll(/VAG: "([^"]*)"/g)].map((m) => `/sv${m[1]}`)];
}))].map((vag) => hem + vag);
const bilder = new Set();
/* Bredden en iPhone 17 på högkant hämtar: den första regeln i sizes som gäller, gånger 393 punkter och 3 i skärpa. */
const behover = (sizes) => {
  for (const del of sizes.split(/,(?![^(]*\))/).map((s) => s.trim())) {
    const regel = del.match(/^(\(.*\))\s/)?.[1] ?? "";
    if (/min-width/.test(regel) || /min-aspect-ratio|landscape/.test(regel)) continue;
    const matt = del.slice(regel.length).match(/([\d.]+)(vw|px)/);
    return matt ? Number(matt[1]) * (matt[2] === "vw" ? 3.93 : 1) * 3 : 1179;
  }
  return 1179;
};
for (const s of sidor) {
  const html = await fetch(s).then((r) => r.text()).catch(() => "");
  for (const [tagg] of html.replaceAll("&amp;", "&").matchAll(/<(?:img|source|link)\b[^>]*>/g)) {
    const minst = behover(tagg.match(/\b(?:image)?sizes="([^"]*)"/i)?.[1] ?? ""), finns = [...tagg.matchAll(/(\/_next\/image\?url=[^&"\s]+&w=(\d+)&q=\d+)/g)];
    const ratt = finns.filter(([, , w]) => Number(w) >= minst).sort((a, b) => a[2] - b[2])[0] ?? finns.at(-1);
    if (ratt) bilder.add(hem + ratt[1]);
  }
}
const ko = [...bilder], borjan = Date.now();
const slut = borjan + 6 * 60_000;
let klara = 0;
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let u = ko.shift(); u && Date.now() < slut; u = ko.shift()) await fetch(u, { headers: { accept: "image/avif,image/webp,*/*" } }).then(async (r) => { await r.arrayBuffer(); klara += r.ok ? 1 : 0; }).catch(() => {});
}));
console.log(`Värmde ${klara} av ${bilder.size} bilder från ${sidor.length} sidor på ${Math.round((Date.now() - borjan) / 1000)} s`);
