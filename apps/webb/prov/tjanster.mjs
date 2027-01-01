/**
 * Låtsastjänster för provbutiken: Shopify, kundkonto, databas, mejl, AI, bildtjänster och väder. Allt i ett.
 * Databasen är riktig Postgres som körs i minnet, med våra egna migreringar. Shopify svarar bara på det frågan ber om,
 * så ett fält som glömts i frågan saknas här också.
 *
 *   node prov/tjanster.mjs            startar på 3106
 *   POST /styr {"shopify":"nere"}     nere | seg | null för shopify, konto, databas, mejl, ai, bild, vader.
 *                                     shopify kan också vara "fel200" (ett fel med status 200) och mejl "nekad" (adressen finns inte)
 *                                     kassa "http" lägger kassan utan https även när den annars har det, och "trasig" svarar med ett fel
 *   GET  /styr                        vad som har skickats: mejl och anrop
 */
import { PGlite } from "@electric-sql/pglite";
import { parse } from "graphql";
import { createHmac, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { sortiment, vardvaror } from "./skor.mjs";

const PORT = Number(process.env.KARDUA_TJANSTPORT ?? 3106);
const HEM = `http://localhost:${PORT}`;
/* KARDUA_KASSATLS: en mapp med nyckel.pem och bevis.pem. Då ligger kassan på https, porten efter, för Shopifys inbyggda kassa i appen öppnar inget annat. */
const TLS = process.env.KARDUA_KASSATLS, KASSAHEM = `https://localhost:${PORT + 1}`;
const rot = new URL("../../../", import.meta.url).pathname;
const bilder = new URL("../public/bilder/", import.meta.url).pathname;

/* KARDUA_PROVANTAL: så få skor som på öppningsdagen. 0 är en tom butik. */
const hela = sortiment(), produkter = hela.slice(0, Number(process.env.KARDUA_PROVANTAL ?? 1e9));
const alla = [...hela, ...vardvaror];
const lage = {};
const logg = { mejl: [], anrop: {}, fel: [] };

/* ---------- Shopify ---------- */

const korgar = new Map();
const variant = (id) => { for (const p of alla) { const v = p.variants.find((x) => x.id === id); if (v) return { ...v, __typename: "ProductVariant", product: p }; } return null; };
const pengar = (n) => ({ amount: n.toFixed(2), currencyCode: "SEK" });
const sida = (lista, { first = 10, after } = {}) => { const fran = after ? Number(Buffer.from(after, "base64").toString()) : 0; const nodes = lista.slice(fran, fran + first); return { nodes, edges: nodes.map((node) => ({ node })), pageInfo: { hasNextPage: fran + first < lista.length, endCursor: nodes.length ? Buffer.from(String(fran + first)).toString("base64") : null } }; };
const korg = (k) => {
  const rader = k.rader.map((r) => { const v = variant(r.variant); return { __typename: "CartLine", id: r.id, quantity: r.antal, attributes: r.attribut ?? [], merchandise: v, cost: { amountPerQuantity: v.price, compareAtAmountPerQuantity: v.compareAtPrice, totalAmount: pengar(v.price.amount * r.antal), subtotalAmount: pengar(v.price.amount * r.antal) } }; });
  const summa = pengar(rader.reduce((s, r) => s + Number(r.cost.totalAmount.amount), 0));
  return { id: k.id, checkoutUrl: `${TLS && lage.kassa !== "http" ? KASSAHEM : HEM}/kassa/${encodeURIComponent(k.id.split("/").at(-1).split("?")[0])}?locale=${k.sprak}`, totalQuantity: rader.reduce((s, r) => s + r.quantity, 0), note: null, cost: { subtotalAmount: summa, totalAmount: summa }, buyerIdentity: k.kopare, discountCodes: [], lines: rader };
};
/* {"kvar": {"<variant>": 2}} i /styr: så många par finns. */
const kvar = (id) => lage.kvar?.[id] ?? 99;
const forfa = (target) => ({ varning: "MERCHANDISE_NOT_ENOUGH_STOCK", message: "Not enough stock.", target });
const laggRad = (k, l) => {
  const v = variant(l.merchandiseId);
  if (!v) return { field: ["lines"], message: "The merchandise with id does not exist.", code: "INVALID" };
  if (!v.availableForSale) return { varning: "MERCHANDISE_OUT_OF_STOCK", message: `The product '${v.product.title}' is already sold out.`, target: l.merchandiseId };
  const finns = k.rader.find((r) => r.variant === l.merchandiseId);
  const vill = (finns?.antal ?? 0) + (l.quantity ?? 1), antal = Math.min(vill, kvar(l.merchandiseId));
  if (finns) finns.antal = antal; else k.rader.push({ id: `gid://shopify/CartLine/${randomUUID()}?cart=${k.id.split("/").at(-1)}`, variant: l.merchandiseId, antal });
  return antal < vill ? forfa(l.merchandiseId) : null;
};
const svaraKorg = (k, fel) => ({ cart: k ? korg(k) : null, userErrors: fel && !fel.varning ? [fel] : [], warnings: fel?.varning ? [{ code: fel.varning, message: fel.message, target: fel.target }] : [] });
const saknas = { field: ["cartId"], message: "The specified cart does not exist.", code: "INVALID" };
/* Vad varje fält med argument svarar. Allt annat läses rakt ur produkten. */
const falt = {
  products: (o, a) => sida((o.products ?? produkter).filter((p) => !/available_for_sale:true/.test(a.query ?? "") || p.availableForSale), a),
  product: (o, a) => (a.handle || a.id ? alla.find((p) => p.handle === a.handle || p.id === a.id) ?? null : o.product),
  collection: (o, a) => (a.handle === "skovard" ? { __typename: "Collection", products: vardvaror } : null),
  images: (o, a) => sida(o.images, a), variants: (o, a) => sida(o.variants, a), lines: (o, a) => sida(o.lines, a), lineItems: (o, a) => sida(o.lineItems, a), orders: (o, a) => sida(o.orders, a),
  fulfillments: (o, a) => sida(o.fulfillments ?? [], a),
  metafields: (o, a) => a.identifiers.map((i) => o.metafields.find((m) => m.key === i.key && m.namespace === i.namespace) ?? null),
  metafield: (o, a) => o.metafields.find((m) => m.key === a.key && m.namespace === a.namespace) ?? null,
  priceRange: (o) => ({ minVariantPrice: o.variants.map((v) => v.price).sort((a, b) => a.amount - b.amount)[0], maxVariantPrice: o.variants.map((v) => v.price).sort((a, b) => b.amount - a.amount)[0] }),
  compareAtPriceRange: (o) => { const p = o.variants.map((v) => v.compareAtPrice ?? { amount: "0.0", currencyCode: "SEK" }); return { minVariantPrice: p.sort((a, b) => a.amount - b.amount)[0], maxVariantPrice: p.at(-1) }; },
  cart: (o, a) => { if (o.__typename === "svar" || !a.id) return o.cart; const k = korgar.get(a.id); return k ? korg(k) : null; },
  cartCreate: (o, a, sprak) => { const k = { id: `gid://shopify/Cart/${randomUUID().replaceAll("-", "")}?key=${randomUUID().replaceAll("-", "")}`, rader: [], kopare: { countryCode: a.input?.buyerIdentity?.countryCode ?? null, customer: a.input?.buyerIdentity?.customerAccessToken ? { id: "1" } : null, email: null }, sprak }; const fel = (a.input?.lines ?? []).map((l) => laggRad(k, l)).find(Boolean); if (!fel || k.rader.length) korgar.set(k.id, k); return svaraKorg(fel && !k.rader.length ? null : k, fel); },
  cartLinesAdd: (o, a) => { const k = korgar.get(a.cartId); if (!k) return svaraKorg(null, saknas); return svaraKorg(k, a.lines.map((l) => laggRad(k, l)).find(Boolean)); },
  cartLinesUpdate: (o, a) => {
    const k = korgar.get(a.cartId); if (!k) return svaraKorg(null, saknas);
    let fel = null;
    for (const l of a.lines) {
      const r = k.rader.find((x) => x.id === l.id); if (!r) { fel = { field: ["lines"], message: "The merchandise line with id does not exist.", code: "INVALID" }; continue; }
      if (l.merchandiseId) { const v = variant(l.merchandiseId); if (!v?.availableForSale) { fel = { varning: "MERCHANDISE_OUT_OF_STOCK", message: "sold out", target: l.merchandiseId }; continue; } const annan = k.rader.find((x) => x !== r && x.variant === l.merchandiseId); if (annan) { annan.antal += l.quantity ?? r.antal; k.rader = k.rader.filter((x) => x !== r); continue; } r.variant = l.merchandiseId; }
      if (l.quantity !== undefined) { r.antal = Math.min(l.quantity, kvar(r.variant)); if (r.antal < l.quantity) fel = forfa(r.variant); }
      k.rader = k.rader.filter((x) => x.antal > 0);
    }
    return svaraKorg(k, fel);
  },
  cartLinesRemove: (o, a) => { const k = korgar.get(a.cartId); if (!k) return svaraKorg(null, saknas); k.rader = k.rader.filter((r) => !a.lineIds.includes(r.id)); return svaraKorg(k); },
  cartBuyerIdentityUpdate: (o, a) => { const k = korgar.get(a.cartId); if (!k) return svaraKorg(null, saknas); if (a.buyerIdentity.customerAccessToken) k.kopare.customer = { id: "1" }; return svaraKorg(k); },
  customer: (o) => o.customer,
  shop: () => ({ name: "Provbutiken" }),
};
const vardet = (n, v) => n.kind === "Variable" ? v[n.name.value] : n.kind === "IntValue" ? Number(n.value) : n.kind === "ListValue" ? n.values.map((x) => vardet(x, v)) : n.kind === "ObjectValue" ? Object.fromEntries(n.fields.map((f) => [f.name.value, vardet(f.value, v)])) : n.kind === "NullValue" ? null : n.value;
/** Svarar med just de fält frågan ber om. */
function valj(o, urval, v, dok, sprak) {
  if (o === null || o === undefined) return null;
  if (Array.isArray(o)) return o.map((x) => valj(x, urval, v, dok, sprak));
  const ut = {};
  for (const s of urval.selections) {
    if (s.kind === "InlineFragment") { if (!o.__typename || !s.typeCondition || s.typeCondition.name.value === o.__typename) Object.assign(ut, valj(o, s.selectionSet, v, dok, sprak)); continue; }
    if (s.kind === "FragmentSpread") { Object.assign(ut, valj(o, dok.definitions.find((d) => d.kind === "FragmentDefinition" && d.name.value === s.name.value).selectionSet, v, dok, sprak)); continue; }
    const namn = s.name.value, arg = Object.fromEntries((s.arguments ?? []).map((a) => [a.name.value, vardet(a.value, v)]));
    const rat = falt[namn] && !(namn === "cart" && o.cart) ? falt[namn](o, arg, sprak) : sprak === "en" && o._en?.[namn] !== undefined ? o._en[namn] : o[namn];
    if (rat === undefined) throw new Error(`Okänt fält i frågan: ${o.__typename ?? ""}.${namn}`);
    ut[s.alias?.value ?? namn] = s.selectionSet ? valj(rat, s.selectionSet, v, dok, sprak) : rat;
  }
  return ut;
}
let kontroll = null;
/* Finns Shopifys eget schema på datorn prövas varje fråga också mot det: KARDUA_SCHEMA=/väg/till/storefront.json(.br) */
if (process.env.KARDUA_SCHEMA) {
  const { buildClientSchema, validate } = await import("graphql"); const { brotliDecompressSync } = await import("node:zlib");
  kontroll = process.env.KARDUA_SCHEMA.split(",").map((f) => { const b = readFileSync(f); const j = JSON.parse(f.endsWith(".br") ? brotliDecompressSync(b) : b); return buildClientSchema(j.data ?? j, { assumeValid: true }); }).map((schema) => (d) => validate(schema, d).map((e) => e.message));
}
function graphql(kropp, rotobjekt, schema = 0) {
  const { query, variables = {} } = kropp;
  const dok = parse(query);
  const op = dok.definitions.find((d) => d.kind === "OperationDefinition");
  const fel = kontroll?.[schema]?.(dok) ?? [];
  const namn = op.name?.value ?? op.selectionSet.selections[0].name.value;
  logg.anrop[namn] = (logg.anrop[namn] ?? 0) + 1;
  if (fel.length) { logg.fel.push(`${namn}: ${fel[0]}`); return { errors: fel.map((message) => ({ message })) }; }
  try { return { data: valj(rotobjekt, op.selectionSet, variables, dok, String(variables.sprak ?? "SV").toLowerCase()) }; } catch (e) { logg.fel.push(`${namn}: ${e.message}`); return { errors: [{ message: e.message }] }; }
}

/* ---------- Kundkonto ---------- */

const koder = new Map(), tillgangar = new Map();
const jwt = (o) => ["eyJhbGciOiJub25lIn0", Buffer.from(JSON.stringify(o)).toString("base64url"), "x"].join(".");
const ordrar = [];
export function gorOrder({ kund = "7001", dagar = 3, status = "FULFILLED", avbestalld = false, rader }) {
  const nr = 1001 + ordrar.length;
  const o = { __typename: "Order", kund, id: `gid://shopify/Order/${nr}`, name: `#${nr}`, number: nr, processedAt: new Date(Date.now() - dagar * 864e5).toISOString(), createdAt: new Date(Date.now() - dagar * 864e5).toISOString(), cancelledAt: avbestalld ? new Date().toISOString() : null, financialStatus: "PAID", fulfillmentStatus: status, statusPageUrl: `${HEM}/order/${nr}`, email: "kund@exempel.invalid",
    totalPrice: pengar(rader.reduce((s, [v, n]) => s + Number(variant(v).price.amount) * n, 0)),
    fulfillments: status === "UNFULFILLED" ? [] : [{ status: "SUCCESS", latestShipmentStatus: dagar > 2 ? "DELIVERED" : "IN_TRANSIT", estimatedDeliveryAt: null, updatedAt: new Date(Date.now() - (dagar - 2) * 864e5).toISOString(), createdAt: new Date(Date.now() - (dagar - 1) * 864e5).toISOString(), trackingInformation: [{ company: "PostNord", number: "00373500489530470000", url: "https://www.postnord.se/vara-verktyg/spara-brev-paket-och-pall?shipmentId=00373500489530470000" }], events: [] }],
    lineItems: rader.map(([v, n], i) => { const x = variant(v); return { __typename: "LineItem", id: `gid://shopify/LineItem/${nr}${i}`, title: x.product.title, variantTitle: x.title, quantity: n, refundableQuantity: n, productId: x.product.id, variantId: x.id, image: x.image, price: x.price, totalPrice: pengar(x.price.amount * n), variantOptions: x.selectedOptions }; }) };
  ordrar.unshift(o);
  return o;
}
const kop = (p, k) => hela[p].variants.filter((v) => v.availableForSale)[k].id;
gorOrder({ dagar: 40, rader: [[kop(2, 3), 1]] });
gorOrder({ dagar: 9, rader: [[kop(70, 4), 1], [vardvaror[0].variants[0].id, 1]] });
gorOrder({ dagar: 1, status: "UNFULFILLED", rader: [[kop(5, 5), 1]] });

/* ---------- Databasen ---------- */

const db = new PGlite();
await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
for (const f of readdirSync(`${rot}supabase/migrations`).sort()) await db.exec(readFileSync(`${rot}supabase/migrations/${f}`, "utf8"));
await db.exec("grant usage on schema public to service_role; set role service_role;");
/** Så mycket av Supabase gränssnitt som sajten använder: funktioner, och rader som läggs till, ändras och tas bort. */
async function supabase(metod, vag, fraga, kropp, huvud) {
  const m = vag.match(/^\/rest\/v1\/(rpc\/)?(\w+)$/);
  if (!m) return [404, { message: "okänd väg" }];
  const namn = m[2];
  try {
    if (m[1]) {
      const { rows: typer } = await db.query("select p.proname, pg_get_function_arguments(p.oid) as a, p.prorettype::regtype::text as ut from pg_proc p where p.proname = $1 and p.pronamespace = 'public'::regnamespace", [namn]);
      if (!typer.length) return [404, { message: `funktionen ${namn} finns inte` }];
      const typ = Object.fromEntries(typer[0].a.split(", ").filter(Boolean).map((x) => { const [n, ...t] = x.split(" "); return [n, t.join(" ").replace(/ DEFAULT.*/i, "")]; }));
      const nycklar = Object.keys(kropp ?? {});
      const varden = nycklar.map((k) => (typ[k] === "jsonb" ? JSON.stringify(kropp[k]) : kropp[k]));
      const { rows } = await db.query(`select public.${namn}(${nycklar.map((k, i) => `${k} => $${i + 1}::${typ[k]}`).join(", ")}) as svar`, varden);
      return typer[0].ut === "void" ? [204, null] : [200, rows[0]?.svar ?? null];
    }
    const villkor = [...fraga].filter(([k]) => !["select", "columns", "on_conflict", "order", "limit"].includes(k)), arg = [];
    const dar = villkor.map(([k, x]) => { const [op, ...rest] = x.split("."); const v = rest.join("."); if (op === "is") return `${k} is ${v}`; arg.push(v); return `${k}::text ${{ eq: "=", lt: "<", gt: ">", gte: ">=", lte: "<=" }[op]} $${arg.length}`; }).join(" and ") || "true";
    const falten = fraga.get("select") ?? "*";
    if (metod === "POST") {
      const rad = Array.isArray(kropp) ? kropp[0] : kropp, k = Object.keys(rad);
      const { rows } = await db.query(`insert into public.${namn} (${k}) values (${k.map((_, i) => `$${i + 1}`)}) ${/merge-duplicates/.test(huvud.prefer ?? "") ? `on conflict (${fraga.get("on_conflict")}) do update set ${k.map((x) => `${x} = excluded.${x}`)}` : ""} returning ${falten}`, k.map((x) => rad[x]));
      return [201, /vnd.pgrst.object/.test(huvud.accept ?? "") ? rows[0] : rows];
    }
    if (metod === "PATCH") { const k = Object.keys(kropp); const n = arg.length; await db.query(`update public.${namn} set ${k.map((x, i) => `${x} = $${n + i + 1}`)} where ${dar}`, [...arg, ...k.map((x) => kropp[x])]); return [204, null]; }
    if (metod === "DELETE") { const { rows } = await db.query(`delete from public.${namn} where ${dar} returning *`, arg); return fraga.has("select") ? [200, rows] : [204, null]; }
    const { rows } = await db.query(`select ${falten} from public.${namn} where ${dar}`, arg);
    return [200, /vnd.pgrst.object/.test(huvud.accept ?? "") ? rows[0] ?? null : rows];
  } catch (e) { logg.fel.push(`databasen ${namn}: ${e.message}`); return [400, { message: e.message, code: e.code }]; }
}

/* ---------- Bilder ---------- */

const mapp = join(tmpdir(), "kardua-provbilder"); mkdirSync(mapp, { recursive: true });
/** Gör leverantörsbilder av våra egna foton: på vitt, på höjden, breda, för små eller friställda. */
async function bild(namn) {
  const [foto, slag] = namn.split("__");
  const fil = join(mapp, `${foto}-${slag}.${slag === "fri" ? "png" : "jpg"}`);
  if (existsSync(fil)) return readFileSync(fil);
  const fri = `${bilder}${foto}-fri.webp`, hel = `${bilder}${foto}.webp`;
  const b = slag === "fri" ? await sharp(fri).resize(2000).png().toBuffer()
    : slag === "vit" ? await sharp({ create: { width: 2000, height: 2000, channels: 3, background: "#ffffff" } }).composite([{ input: await sharp(fri).resize(1700, 1700, { fit: "inside" }).toBuffer() }]).jpeg({ quality: 88 }).toBuffer()
    : slag === "liten" ? await sharp({ create: { width: 600, height: 600, channels: 3, background: "#f4f4f2" } }).composite([{ input: await sharp(fri).resize(500, 500, { fit: "inside" }).toBuffer() }]).jpeg({ quality: 70 }).toBuffer()
    : await sharp(hel).resize(...{ hog: [1200, 1600], bred: [2400, 1350], miljo: [2400, 1600] }[slag], { fit: "cover" }).jpeg({ quality: 88 }).toBuffer();
  writeFileSync(fil, b);
  return b;
}

/* ---------- Servern ---------- */

const las = async (req) => { const b = []; for await (const d of req) b.push(d); return Buffer.concat(b); };
const tjanst = { "prov.myshopify.com": "shopify", "api.resend.com": "mejl", "api.anthropic.com": "ai", "api.fashn.ai": "bild", "fal.run": "bild", "api.met.no": "vader" };
const provbild = async () => `data:image/jpeg;base64,${(await sharp(`${bilder}kat-sneakers-telefon.webp`).resize(1024, 1365, { fit: "cover" }).jpeg({ quality: 80 }).toBuffer()).toString("base64")}`;

const svara = async (req, res) => {
  const url = new URL(req.url, HEM), kropp = await las(req);
  const skicka = (status, data, huvud = {}) => { res.writeHead(status, { "Content-Type": Buffer.isBuffer(data) ? "image/jpeg" : typeof data === "string" ? "text/html; charset=utf-8" : "application/json", ...huvud }); res.end(data === null ? undefined : Buffer.isBuffer(data) || typeof data === "string" ? data : JSON.stringify(data)); };
  const json = () => { try { return JSON.parse(kropp.toString("utf8")); } catch { return null; } };
  try {
    if (url.pathname === "/styr") {
      if (req.method === "GET") return skicka(200, { lage, ...logg, ordrar: ordrar.length });
      const { rensa, slutsald, tillbaka, order, ...nytt } = json() ?? {};
      Object.assign(lage, nytt);
      if (rensa) { logg.mejl = []; logg.anrop = {}; logg.fel = []; }
      if (order) gorOrder(order);
      for (const [v, x] of [[slutsald, false], [tillbaka, true]]) if (v) for (const p of alla) for (const y of p.variants) if (y.id === v || p.handle === v) { y.availableForSale = x; p.availableForSale = p.variants.some((z) => z.availableForSale); }
      return skicka(200, { ok: true });
    }
    /* Betalar man finns korgen inte längre, precis som hos Shopify. */
    if (url.pathname.startsWith("/kassa/") && url.searchParams.has("betala")) { for (const id of korgar.keys()) if (id.includes(url.pathname.slice(7))) korgar.delete(id); return skicka(302, null, { Location: url.searchParams.get("betala") }); }
    if (url.pathname.startsWith("/kassa/") && lage.kassa === "trasig") return skicka(500, "<h1>Fel hos kassan</h1>");
    if (url.pathname.startsWith("/kassa/")) return skicka(200, `<!doctype html><meta name=viewport content="width=device-width"><title>Kassan</title><h1>Låtsaskassan</h1><p><a href="?betala=/kassa-klar" style="font-size:2em">Betala</a></p><p id=korg>${url.pathname.slice(7)}</p><p id=sprak>${url.searchParams.get("locale")}</p><p id=kund>${[...korgar.values()].find((k) => k.id.includes(url.pathname.slice(7)))?.kopare.customer ? "inloggad" : "gäst"}</p>`);
    if (url.pathname === "/kassa-klar") return skicka(200, `<!doctype html><meta name=viewport content="width=device-width"><title>Klart</title><h1>Tack för köpet</h1>`);
    if (url.pathname.startsWith("/order/")) return skicka(200, `<!doctype html><title>Order</title><h1>Order ${url.pathname.slice(7)}</h1>`);
    if (url.pathname.startsWith("/supabase/")) {
      if (lage.databas === "nere") return skicka(503, { message: "nere" });
      if (lage.databas === "seg") await new Promise((k) => setTimeout(k, 6000));
      const [status, svar] = await supabase(req.method, url.pathname.slice(9), url.searchParams, json(), req.headers);
      return skicka(status, status === 204 ? null : JSON.stringify(svar), { "Content-Type": "application/json" });
    }
    if (url.pathname === "/konto/auktorisera") { const p = url.searchParams, kod = randomUUID(); koder.set(kod, { nonce: p.get("nonce"), kund: req.headers.cookie?.match(/prov_kund=(\d+)/)?.[1] ?? lage.kund ?? "7001" }); const till = new URL(p.get("redirect_uri")); till.searchParams.set("code", kod); till.searchParams.set("state", p.get("state")); return skicka(302, null, { Location: till.toString() }); }
    if (url.pathname === "/konto/ut") return skicka(302, null, { Location: url.searchParams.get("post_logout_redirect_uri") });

    const [, vard, ...rest] = url.pathname.split("/"), vag = `/${rest.join("/")}`, slag = tjanst[vard] ?? "";
    const styrt = vard === "prov.myshopify.com" && !/graphql.json$/.test(vag) || vag.startsWith("/konto") ? lage.konto : lage[slag];
    if (styrt === "nere") return skicka(503, { message: "nere" });
    if (styrt === "seg") await new Promise((k) => setTimeout(k, 6000));

    if (vard === "cdn.shopify.com") { const n = vag.split("/").at(-1); return skicka(200, await bild(n), { "Content-Type": n.includes("__fri__") ? "image/png" : "image/jpeg", "Cache-Control": "public, max-age=31536000" }); }
    if (vard === "prov.myshopify.com") {
      if (vag === "/.well-known/openid-configuration") return skicka(200, { issuer: "https://prov.myshopify.com", authorization_endpoint: `${HEM}/konto/auktorisera`, token_endpoint: "https://prov.myshopify.com/konto/token", end_session_endpoint: `${HEM}/konto/ut` });
      if (vag === "/.well-known/customer-account-api") return skicka(200, { graphql_api: "https://prov.myshopify.com/konto/graphql.json" });
      if (vag === "/konto/token") {
        const p = new URLSearchParams(kropp.toString()); const fran = p.get("grant_type") === "authorization_code" ? koder.get(p.get("code")) : tillgangar.get(p.get("refresh_token"));
        if (!fran) return skicka(400, { error: "invalid_grant" });
        /* En biljett förnyas bara en gång, som hos den strängaste tjänsten. */
        koder.delete(p.get("code")); tillgangar.delete(p.get("refresh_token"));
        const access_token = `shcat_${randomUUID()}`, refresh_token = `shcrt_${randomUUID()}`; tillgangar.set(access_token, fran); tillgangar.set(refresh_token, fran);
        return skicka(200, { access_token, refresh_token, expires_in: lage.kort ? 1 : 3600, id_token: jwt({ nonce: fran.nonce, sub: fran.kund }) });
      }
      if (vag === "/konto/graphql.json") {
        const k = tillgangar.get(req.headers.authorization); if (!k) return skicka(401, { errors: [{ message: "Unauthorized" }] });
        const customer = { __typename: "Customer", id: `gid://shopify/Customer/${k.kund}`, firstName: k.kund === "7001" ? "Alva" : null, lastName: null, displayName: "Alva", emailAddress: { emailAddress: "kund@exempel.invalid" }, orders: ordrar.filter((o) => o.kund === k.kund) };
        return skicka(200, graphql(json(), { customer }, 1));
      }
      if (/^\/api\/[\d-]+\/graphql\.json$/.test(vag)) {
        if (req.headers["shopify-storefront-private-token"] !== "prov") return skicka(401, { errors: [{ message: "UNAUTHORIZED" }] });
        if (lage.shopify === "fel200") return skicka(200, { errors: [{ message: "Throttled", extensions: { code: "THROTTLED" } }] });
        return skicka(200, graphql(json(), {}));
      }
    }
    if (vard === "api.resend.com" && lage.mejl === "nekad") return skicka(422, { statusCode: 422, name: "validation_error", message: "Invalid `to` field. The email address does not exist." });
    if (vard === "api.resend.com") { const m = json(); logg.mejl.push(m); return skicka(200, { id: randomUUID() }); }
    if (vard === "api.anthropic.com") {
      const { system, messages, output_config } = json(); const text = JSON.stringify(system) + JSON.stringify(messages);
      logg.anrop[`ai ${/granskar foton/.test(text) ? "granska" : "fraga"}`] = (logg.anrop[`ai ${/granskar foton/.test(text) ? "granska" : "fraga"}`] ?? 0) + 1;
      const kund = JSON.stringify(messages);
      let svar;
      if (/granskar foton/.test(text)) svar = { foto: lage.foto ?? "ok", onskan: /naken|naked/i.test(kund) ? "nej" : "ok" };
      else { const lista = [...text.matchAll(/\{\\"handle\\":\\"([^\\]+)\\"/g)].map((m) => m[1]); svar = { typ: "skor", svar: "Tre par som klarar det du beskriver.", skor: (lage.rad ?? lista.slice(3, 6)).map((handle) => ({ handle, varfor: "Står i katalogen att den tål regn." })) }; }
      return skicka(200, { id: `msg_${randomUUID()}`, type: "message", role: "assistant", model: "prov", content: [{ type: "text", text: JSON.stringify(svar) }], stop_reason: output_config ? "end_turn" : "end_turn", stop_sequence: null, usage: { input_tokens: Math.round(text.length / 3.5), output_tokens: 60 } });
    }
    if (vard === "api.fashn.ai") return vag === "/v1/run" ? skicka(200, { id: randomUUID(), error: null }) : skicka(200, { id: "x", status: "completed", output: [await provbild()], error: null });
    if (vard === "fal.run") return skicka(200, { images: [{ url: await provbild() }] });
    if (vard === "api.met.no") {
      const nu = new Date(); nu.setUTCHours(0, 0, 0, 0);
      return skicka(200, { properties: { timeseries: Array.from({ length: 48 }, (_, i) => ({ time: new Date(nu.getTime() + i * 36e5).toISOString().replace(".000", ""), data: { instant: { details: { air_temperature: (lage.grad ?? 3) + Math.sin(i / 4) * 2 } }, next_1_hours: { details: { precipitation_amount: i % 24 > 14 ? 1.2 : 0 } } } })) } });
    }
    return skicka(404, { message: `ingen låtsastjänst för ${url.pathname}` });
  } catch (e) { logg.fel.push(`${url.pathname}: ${e.stack?.slice(0, 300)}`); return skicka(500, { message: e.message }); }
};
http.createServer(svara).listen(PORT, () => console.log(`Låtsastjänsterna är igång på ${HEM}`));
if (TLS) https.createServer({ key: readFileSync(join(TLS, "nyckel.pem")), cert: readFileSync(join(TLS, "bevis.pem")) }, svara).listen(PORT + 1);
export const skrivUnder = (kropp, hemlig) => createHmac("sha256", hemlig).update(kropp).digest("base64");
