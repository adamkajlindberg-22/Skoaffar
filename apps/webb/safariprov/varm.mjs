/** Hämtar bilderna på sidorna som provet öppnar, i de bredder en iPhone frågar efter, så att servern redan har dem. */
import { readFileSync } from "node:fs";

const [hem, ...prov] = process.argv.slice(2);
const sidor = [...new Set(prov.flatMap((f) => {
  const text = readFileSync(f, "utf8");
  return [...[...text.matchAll(/localhost:3101([^\s"]*)/g)].map((m) => m[1]), ...[...text.matchAll(/VAG: "([^"]*)"/g)].map((m) => `/sv${m[1]}`)];
}))].map((vag) => hem + vag);
const bilder = new Set();
for (const s of sidor) {
  const html = await fetch(s).then((r) => r.text()).catch(() => "");
  for (const [, vag, bredd] of html.replaceAll("&amp;", "&").matchAll(/(\/_next\/image\?url=[^&"\s]+&w=(\d+)&q=\d+)/g)) if (["640", "828", "1290"].includes(bredd)) bilder.add(hem + vag);
}
const ko = [...bilder], borjan = Date.now();
const slut = borjan + 6 * 60_000;
let klara = 0;
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let u = ko.shift(); u && Date.now() < slut; u = ko.shift()) await fetch(u, { headers: { accept: "image/avif,image/webp,*/*" } }).then(async (r) => { await r.arrayBuffer(); klara += r.ok ? 1 : 0; }).catch(() => {});
}));
console.log(`Värmde ${klara} av ${bilder.size} bilder från ${sidor.length} sidor på ${Math.round((Date.now() - borjan) / 1000)} s`);
