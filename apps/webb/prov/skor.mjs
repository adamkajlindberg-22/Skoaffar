/**
 * Provbutikens sortiment: 240 påhittade skor så som leverantörer brukar lämna dem.
 * Långa namn, luckor, halva storlekar, fel ifyllda fält, foton i alla format, rea utan lägsta pris och slutsålda par.
 * Samma frö ger alltid samma skor, så att ett fel går att hitta igen.
 */
function slumpen(fro) {
  let a = fro >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const handtag = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const leverantorer = ["Norrbo Skofabrik", "Lindesväg", "Calzaturificio Ferrante & Figli S.r.l.", "Osterwald", "Hedda & Holm", "TALVI", "Maison Aubépine", "Kvarnby", "Porto Sela", "Björkvik Footwear International AB", "Nordling 1922", "Sável", "Oak&Tide", "Fjällmo"];
/* Sort, antal, foton att låna, storlekar, pris och ord. */
const sorter = [
  { typ: "sneaker", antal: 58, foto: ["omvag", "kvarter", "sent", "kaj", "grus"], fran: 35, till: 47, pris: [599, 2199], ord: [["Low-top sneaker", "Låg sneaker"], ["Court sneaker", "Tennissko"], ["Runner", "Retrosneaker"], ["Canvas sneaker", "Tygsneaker"]], last: "normal" },
  { typ: "kanga", antal: 34, foto: ["backe", "trapp", "stig"], fran: 36, till: 48, pris: [1199, 3499], ord: [["Lace-up boot", "Snörkänga"], ["Hiking boot", "Vandringskänga"], ["Winter boot", "Vinterkänga"]], klack: 30 },
  { typ: "stovel", antal: 26, foto: ["alle", "pol"], fran: 36, till: 42, pris: [899, 4999], ord: [["Chelsea boot", "Chelseaboot"], ["Knee-high boot", "Hög stövel"], ["Rubber boot", "Gummistövel"]], klack: 35 },
  { typ: "lopsko", antal: 24, foto: ["varv"], fran: 36, till: 48.5, halva: true, pris: [899, 2399], ord: [["Daily trainer", "Löparsko"], ["Trail running shoe", "Terrängsko"]], klack: 34 },
  { typ: "loafer", antal: 22, foto: ["foaje"], fran: 36, till: 46, pris: [899, 2999], ord: [["Penny loafer", "Pennyloafer"], ["Tassel loafer", "Loafer med tofs"]], klack: 22 },
  { typ: "finsko", antal: 18, foto: ["mote", "station"], fran: 39, till: 47, halva: true, pris: [1299, 4499], ord: [["Oxford", "Oxford"], ["Derby", "Derby"], ["Brogue", "Brogue"]], klack: 26 },
  { typ: "pump", antal: 16, foto: ["premiar"], fran: 34, till: 42, pris: [699, 2899], ord: [["Pump", "Pumps"], ["Block heel pump", "Pumps med blockklack"], ["Stiletto", "Stilettpumps"]], klack: 75 },
  { typ: "sandal", antal: 16, foto: ["brygga"], fran: 35, till: 46, pris: [399, 1599], ord: [["Two-strap sandal", "Sandal med två remmar"], ["Sandal", "Sandal"]], klack: 18 },
  { typ: "ballerina", antal: 14, foto: ["torg", "vals"], fran: 34, till: 42, pris: [499, 1999], ord: [["Ballet flat", "Ballerina"], ["Mary Jane", "Ballerina med rem"]], klack: 8 },
  { typ: "toffla", antal: 12, foto: ["sondag"], fran: 35, till: 47, pris: [299, 999], ord: [["Felt slipper", "Filttoffla"], ["Clog", "Träsko"]], klack: 15 },
];
const modeller = ["Aske", "Brink", "Dalarö", "Elsa", "Furu", "Gotska", "Havre", "Ivar", "Jarl", "Kloster", "Lova", "Mynta", "Näs", "Ola", "Pelle", "Rönn", "Sigrid", "Tind", "Ulva", "Vira", "Ylva", "Åsa", "Älv", "Ö-Vik", "Marstrand", "Santorella", "Montebruno", "L'Atelier Nº 7", "Sankt Eriksplan"];
const farger = { svart: ["Black", "Svart", "svart"], vit: ["Off White", "Vit", "vit"], brun: ["Dark Brown", "Mörkbrun", "brun"], konjak: ["Cognac", "Konjak", "konjak"], marin: ["Navy", "Marinblå", "marin"], gra: ["Grey", "Grå", "gra"], gron: ["Olive", "Olivgrön", "gron"], beige: ["Sand", "Sand", "beige"], vinrod: ["Burgundy", "Vinröd", "vinrod"] };
const fargnycklar = Object.keys(farger);
const material = { sneaker: ["lader", "textil", "mocka"], kanga: ["lader", "mocka"], stovel: ["lader", "mocka", "gummi"], lopsko: ["textil"], loafer: ["lader", "mocka"], finsko: ["lader"], pump: ["lader", "mocka", "textil"], sandal: ["lader", "annat"], ballerina: ["lader", "textil"], toffla: ["textil", "lader"] };
const snore = new Set(["sneaker", "kanga", "lopsko", "finsko"]);

/** Leverantörens text, ofta på fel språk, med listor, versaler och måttangivelser mitt i. */
const texter = [
  (n) => `${n} är gjord för långa dagar. Ovandelen är mjuk från början och sulan går att byta när den är sliten.`,
  (n) => `Upper: 100% cow leather • Lining: textile • Outsole: rubber • Heel height: 3 cm. ${n} runs true to size. Made in Portugal.`,
  () => "",
  (n) => `${n.toUpperCase()} – NYHET! Vår mest älskade modell är tillbaka i en ny färg. Kombinera med jeans eller kostym. Innersulan går att ta ur och ersätta med eget inlägg. Skon är sydd för hand av tolv personer i en liten verkstad och varje par tar ungefär fyra timmar att göra klart. Lädret kommer från ett garveri som ligger åtta kilometer bort. Förvara skorna med skoblock och låt dem vila en dag mellan gångerna. Torka av med en fuktig trasa och smörj med neutral kräm. ${"Den här texten är lång, som leverantörers texter ofta är. ".repeat(4)}`,
  (n) => `Sko med smal läst och tunn sula. ${n} passar bäst till en smal fot.`,
];

const metafalt = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null).map(([key, value]) => ({ namespace: "kardua", key, value: typeof value === "object" && !value.fil ? JSON.stringify(value) : value.fil ? "gid://shopify/MediaImage/1" : String(value), reference: value.fil ? { __typename: "MediaImage", image: value.fil } : null }));
const cdn = (namn, bredd, hojd) => ({ url: `https://cdn.shopify.com/s/files/1/0900/1234/files/${namn}?v=1767000000`, altText: null, width: bredd, height: hojd });

export function sortiment(fro = 7) {
  const r = slumpen(fro);
  const val = (l) => l[Math.floor(r() * l.length)];
  const kr = (n) => ({ amount: Number.isInteger(n) ? `${n}.0` : n.toFixed(2), currencyCode: "SEK" });
  const ut = [];
  const sedda = new Set();
  let nr = 0;
  for (const s of sorter) for (let i = 0; i < s.antal; i++) {
    nr++;
    const lev = val(leverantorer), modell = val(modeller), farg = val(fargnycklar), [en, sv] = val(s.ord);
    const fler = nr % 24 === 0; /* Alla färger i en och samma produkt, så som många leverantörsappar lägger upp dem. */
    const titel = nr % 11 === 0 ? `${lev} ${modell} ${en} ${farger[farg][0]} Rubber Sole Water Resistant Wide Fit AW26/27 Limited Restock` : nr % 7 === 0 ? `${modell} ${farger[farg][0].toUpperCase()}` : nr % 3 === 0 ? `${modell} ${farger[farg][1].toLowerCase()}` : modell;
    let handle = handtag(nr % 3 === 0 || nr % 7 === 0 ? titel : `${modell}-${sv}-${farger[farg][1]}`).slice(0, 90);
    while (sedda.has(handle)) handle += `-${nr}`;
    sedda.add(handle);
    const mat = val(material[s.typ]);
    const steg = s.halva ? 0.5 : 1;
    const fran = s.fran + (r() < 0.3 ? 1 : 0), till = s.till - (r() < 0.3 ? 2 : 0);
    const storlekar = Array.from({ length: Math.round((till - fran) / steg) + 1 }, (_, k) => fran + k * steg);
    const slut = nr % 20 === 9; /* Hela skon slutsåld. */
    const pris = Math.round((s.pris[0] + r() * (s.pris[1] - s.pris[0])) / 10) * 10 - 1 + (nr % 17 === 0 ? 0.5 : 0);
    const rea = nr % 8 === 0;
    const skriv = (eu) => (nr % 9 === 0 ? `EU ${eu}` : nr % 13 === 0 ? String(eu).replace(".", ",") : nr % 19 === 0 ? `${eu} (UK ${Math.round((eu - 33) * 2) / 2})` : String(eu));
    const namnval = nr % 5 === 0 ? "Size" : nr % 37 === 0 ? "Skostorlek" : "Storlek";
    const fargval = fler ? [farg, ...fargnycklar.filter((f) => f !== farg).slice(0, 2)] : [null];
    const foto = val(s.foto);
    /* En tredjedel har bara vita produktbilder, en del har en enda bild, två har ingen alls. */
    const antalFoton = nr === 31 || nr === 142 ? 0 : nr % 6 === 0 ? 1 : 2 + Math.floor(r() * 7);
    const format = nr % 4 === 0 ? ["hog", 1200, 1600] : nr % 4 === 1 ? ["vit", 2000, 2000] : nr % 4 === 2 ? ["bred", 2400, 1350] : ["liten", 600, 600];
    const bilder = Array.from({ length: antalFoton }, (_, k) => ({ ...cdn(`${foto}__${k === 0 ? format[0] : ["miljo", "vit", "hog", "bred"][k % 4]}__${handle}-${k + 1}.jpg`, k === 0 ? format[1] : [2400, 2000, 1200, 2400][k % 4], k === 0 ? format[2] : [1600, 2000, 1600, 1350][k % 4]), altText: k === 0 && nr % 2 ? `${titel}` : null }));
    const varianter = fargval.flatMap((f, fi) => storlekar.map((eu, k) => ({
      id: `gid://shopify/ProductVariant/${nr}${fi}${String(eu).replace(".", "")}`,
      availableForSale: !slut && !(r() < 0.18) && !(fler && fi === 2), quantityAvailable: null,
      selectedOptions: [...(f ? [{ name: nr % 48 === 0 ? "Color" : "Färg", value: farger[f][nr % 48 === 0 ? 0 : 1] }] : []), { name: namnval, value: skriv(eu) }],
      price: kr(nr % 29 === 0 && k > storlekar.length - 3 ? pris + 100 : pris), compareAtPrice: rea ? kr(Math.round(pris * 1.35)) : null,
      title: skriv(eu), sku: `K-${nr}-${fi}-${eu}`, barcode: nr % 10 === 0 ? null : `73${String(nr).padStart(5, "0")}${fi}${String(Math.round(eu * 10)).padStart(4, "0")}`,
      image: f && bilder[fi] ? bilder[fi] : (bilder[0] ?? null),
    })));
    const innermatt = nr % 5 === 2 ? undefined : Object.fromEntries(storlekar.filter((_, k) => !(nr % 14 === 0 && k % 3 === 0)).map((eu) => [String(eu), { langd: Math.round((eu * 20) / 3 - (nr % 23 === 0 ? 6 : 0)), ...(nr % 3 ? { bredd: Math.round(98 + (eu - 42) * 2.1) } : {}), kalla: "leverantor" }]));
    const gummi = mat === "gummi";
    const falt = {
      skotyp: s.typ, innermatt, last: nr % 6 === 1 ? undefined : nr % 10 === 3 ? "bred" : nr % 10 === 7 ? "smal" : "normal", farg: nr % 12 === 5 ? undefined : farger[farg][2],
      material_ovandel: mat, material_foder: nr % 9 === 4 ? undefined : r() < 0.5 ? "textil" : "lader", material_yttersula: s.typ === "finsko" ? "lader" : "gummi", material_snoren: snore.has(s.typ) ? "textil" : undefined,
      klackhojd: nr % 7 === 1 ? undefined : (s.klack ?? 25) + Math.round(r() * 12) - 6,
      underlag: { sneaker: ["gata"], kanga: ["gata", "gras", "sno"], stovel: ["gata", "gras"], lopsko: ["gata", "gras"], loafer: ["gata", "inne"], finsko: ["gata", "inne"], pump: ["inne"], sandal: ["gata"], ballerina: ["gata", "inne"], toffla: ["inne"] }[s.typ],
      vader: gummi ? ["regn", "slask"] : { sneaker: ["torrt"], kanga: ["torrt", "regn", "slask", "minusgrader"], stovel: ["torrt", "regn"], lopsko: ["torrt"], loafer: ["torrt"], finsko: ["torrt"], pump: ["torrt"], sandal: ["torrt", "varme"], ballerina: ["torrt", "varme"], toffla: ["torrt"] }[s.typ],
      leveransdagar: nr % 15 === 0 ? undefined : [3 + (nr % 4), 7 + (nr % 9)], lagsta_pris_30: rea && nr % 16 ? Math.round(pris * 1.1) : undefined,
      tillverkare: nr % 4 === 3 ? undefined : { namn: lev, adress: "Via dell'Industria 14, 62012 Civitanova Marche, Italien", epost: "compliance@exempel.invalid" },
      ansvarig_eu: nr % 4 === 3 ? undefined : { namn: "Exempelimport GmbH", adress: "Hafenstraße 1, 20457 Hamburg, Tyskland", epost: "gpsr@exempel.invalid" },
      skovard: mat === "lader" ? ["kram", "borste"] : mat === "mocka" ? ["mockaborste"] : undefined,
      fri_bild: nr % 3 === 1 ? { fil: cdn(`${foto}__fri__${handle}.png`, 2000, 900) } : undefined,
      farggrupp: undefined,
    };
    /* Fel som händer när någon fyller i för hand. */
    if (nr === 12) falt.last = "Wide";
    if (nr === 13) falt.farg = "Cognac";
    if (nr === 14) falt.material_ovandel = "Leather";
    if (nr === 15) falt.innermatt = undefined;
    if (nr === 16) falt.vader = ["Regn", "torrt"];
    if (nr === 18) falt.leveransdagar = [14, 3];
    if (nr === 19) falt.innermatt = { 39: { langd: "260", bredd: "95" }, 40: { langd: 26.7 }, 41: { langd: 273 } };
    if (nr === 20) falt.klackhojd = 900;
    if (nr === 21) falt.tillverkare = { namn: lev };
    if (nr === 22) falt.granser = { min: 3 };
    if ([25, 90, 171].includes(nr)) falt.skotyp = nr === 90 ? "Boots" : undefined;
    const produkt = {
      __typename: "Product", id: `gid://shopify/Product/${1000 + nr}`, handle, title: titel, descriptionHtml: `<p>${texter[nr % texter.length](modell).replaceAll(" • ", "</p><ul><li>").replace(/^$/, "")}</p>`, productType: nr % 8 === 5 ? "" : sv, _en: { productType: nr % 8 === 5 ? "" : en }, vendor: lev,
      availableForSale: varianter.some((v) => v.availableForSale), createdAt: new Date(Date.UTC(2026, nr % 12, 1 + (nr % 27))).toISOString(), updatedAt: "2026-12-20T10:00:00Z",
      featuredImage: bilder[0] ?? null, images: bilder, variants: varianter, tags: [],
      options: [...(fler ? [{ name: nr % 48 === 0 ? "Color" : "Färg", optionValues: fargval.map((f) => ({ name: farger[f][nr % 48 === 0 ? 0 : 1] })) }] : []), { name: namnval, optionValues: storlekar.map((e) => ({ name: skriv(e) })) }],
      metafields: metafalt(falt),
    };
    if (nr % 5 === 1) produkt.metafields.push({ namespace: "reviews", key: "rating", value: JSON.stringify({ value: (3.4 + (nr % 16) / 10).toFixed(2), scale_min: "1.0", scale_max: "5.0" }), reference: null }, { namespace: "reviews", key: "rating_count", value: String(3 + nr), reference: null });
    if (nr === 19) produkt.metafields.push({ namespace: "kardua", key: "underlag", value: "{trasig json", reference: null });
    ut.push(produkt);
  }
  /* Fyra modeller i flera färger, som egna produkter. */
  for (const start of [0, 4, 60, 95]) {
    const grupp = ut.slice(start, start + 3);
    for (const p of grupp) p.metafields.push({ namespace: "kardua", key: "farggrupp", value: `grupp-${start}`, reference: null });
  }
  return ut;
}

export const vardvaror = [["kram", "Läderkräm", "Leather cream", ["lader"]], ["borste", "Skoborste", "Shoe brush", ["lader", "textil"]], ["mockaborste", "Mockaborste", "Suede brush", ["mocka"]], ["impregnering", "Impregnering", "Waterproofing spray", ["lader", "mocka", "textil"]], ["block", "Skoblock i ceder", "Cedar shoe trees", ["lader", "mocka"]]].map(([handle, sv, en, mat], i) => ({
  __typename: "Product", id: `gid://shopify/Product/${9000 + i}`, handle, title: sv, _en: { title: en }, descriptionHtml: `<p>${sv} till skorna.</p>`, productType: "Skovård", vendor: "Kvarnby", availableForSale: i !== 4,
  featuredImage: null, images: [], options: [{ name: "Title", optionValues: [{ name: "Default Title" }] }],
  variants: [{ id: `gid://shopify/ProductVariant/9${i}`, availableForSale: i !== 4, title: "Default Title", selectedOptions: [{ name: "Title", value: "Default Title" }], price: { amount: `${89 + i * 40}.0`, currencyCode: "SEK" }, compareAtPrice: null, image: null }],
  metafields: metafalt({ for_material: mat, leveransdagar: [2, 5] }),
}));
