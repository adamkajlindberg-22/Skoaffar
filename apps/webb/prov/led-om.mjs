/**
 * Laddas före sajten i provbutiken (NODE_OPTIONS=--import). Alla tjänster vi köper in svarar då från prov/tjanster.mjs,
 * så att inget prov kan nå en riktig butik, en riktig kund eller kosta pengar.
 */
import dns from "node:dns";
import dnslofte from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { syncBuiltinESMExports } from "node:module";

const HEM = process.env.KARDUA_TJANSTER ?? "http://localhost:3106";
const vardar = new Set(["prov.myshopify.com", "cdn.shopify.com", "api.resend.com", "api.fashn.ai", "fal.run", "v3.fal.media", "api.met.no", "api.anthropic.com"]);
const ny = (u) => { const url = new URL(u); return vardar.has(url.hostname) ? `${HEM}/${url.hostname}${url.pathname}${url.search}` : null; };

const hamta = globalThis.fetch;
globalThis.fetch = (u, i) => {
  const till = ny(typeof u === "string" || u instanceof URL ? u : u.url);
  return hamta(till ? (u instanceof Request ? new Request(till, u) : till) : u, i);
};
/* Bildhämtaren i Next slår upp adressen själv och går förbi fetch. */
const begar = https.request;
https.request = (u, val, klar) => {
  const till = u instanceof URL ? ny(u) : null;
  return till ? http.request(new URL(till), { headers: val.headers, signal: val.signal }, klar) : begar(u, val, klar);
};
const slaUpp = dns.lookup;
dns.lookup = (namn, val, klar) => {
  if (!vardar.has(namn)) return slaUpp(namn, val, klar);
  const svar = typeof val === "function" ? val : klar;
  if (typeof val === "object" && val?.all) svar(null, [{ address: "23.227.60.200", family: 4 }]); else svar(null, "23.227.60.200", 4);
};
const slaUppSen = dnslofte.lookup;
dnslofte.lookup = async (namn, val) => (!vardar.has(namn) ? slaUppSen(namn, val) : val?.all ? [{ address: "23.227.60.200", family: 4 }] : { address: "23.227.60.200", family: 4 });
syncBuiltinESMExports();
