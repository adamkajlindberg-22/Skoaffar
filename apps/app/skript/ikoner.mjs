/* Ritar appikon, startbild och aviseringssymbol ur k-märket i @kardua/design. Kör: npm run ikoner. */
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { ikonfarger as f, ikonSvg, kalk, natt, patio, sken } from "../../../paket/design/logga/ikon.mjs";

const till = fileURLToPath(new URL("../assets/ikoner/", import.meta.url));
const skriv = (namn, val, botten) => {
  const bild = sharp(Buffer.from(ikonSvg(val)));
  return (botten ? bild.flatten({ background: botten }) : bild).png({ compressionLevel: 9 }).toFile(`${till}${namn}.png`);
};
const vit = "#ffffff";

await mkdir(till, { recursive: true });
await skriv("ikon", { ...f, sida: 1024, andel: 0.58 }, patio);
/* iPhone byter ikon när hemskärmen är mörk, och lägger sin egen färg på den grå. */
await skriv("ikon-mork", { ...f, botten: natt, sida: 1024, andel: 0.58 }, natt);
await skriv("ikon-tonad", { botten: "#000000", stapel: "#8C8C8C", snore: vit, sida: 1024, andel: 0.58 }, "#000000");

/* Android beskär ikonen på olika sätt, så k:et ligger innanför de mittersta två tredjedelarna. Den enfärgade tonas av telefonen. */
await skriv("android-fram", { ...f, botten: undefined, sida: 1024, andel: 0.39 });
await skriv("android-enfargad", { stapel: vit, snore: vit, sida: 1024, andel: 0.39 });
await skriv("avisering", { stapel: vit, snore: vit, sida: 96, andel: 0.8, form: "flik" });

await skriv("start", { stapel: natt, snore: patio, sida: 512, andel: 0.9 });
await skriv("favicon", { ...f, sida: 48, andel: 0.68, form: "flik", rund: 0.2 });

/* iPhone får k:et i två lager, så att snöret ligger ovanpå stapeln på riktigt. Färgen per läge står i icon.json. */
const lager = `${till}Kardua.icon/Assets/`, srgb = (h) => `srgb:${[1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(5)).join(",")},1.00000`;
await mkdir(lager, { recursive: true });
await writeFile(`${lager}snore.svg`, ikonSvg({ snore: vit, sida: 1024, andel: 0.58 }));
await writeFile(`${lager}stapel.svg`, ikonSvg({ stapel: vit, sida: 1024, andel: 0.58 }));
const del = (namn, farg, lagen = {}) => ({ "image-name": `${namn}.svg`, name: namn, glass: true, fill: { solid: srgb(farg) }, ...(lagen.tonad ? { "fill-specializations": [{ value: { solid: srgb(farg) } }, { appearance: "tinted", value: { solid: lagen.tonad } }] } : {}) });
await writeFile(`${till}Kardua.icon/icon.json`, JSON.stringify({
  "fill-specializations": [{ value: { solid: srgb(patio) } }, { appearance: "dark", value: { solid: srgb(natt) } }],
  groups: [
    { name: "snore", layers: [del("snore", kalk)], shadow: { kind: "neutral", opacity: 0.5 }, translucency: { enabled: false, value: 0.5 } },
    { name: "stapel", layers: [del("stapel", sken, { tonad: "gray:0.62000,1.00000" })], shadow: { kind: "neutral", opacity: 0.35 }, translucency: { enabled: false, value: 0.5 } },
  ],
  "supported-platforms": { squares: ["iOS"] },
}, null, 2) + "\n");
console.log("Ikonerna är klara.");
