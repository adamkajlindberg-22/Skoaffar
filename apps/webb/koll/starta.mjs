/**
 * Startkontrollen: är allt på plats för att öppna för riktiga kunder?
 *
 *   npm run koll        läser apps/webb/.env.local och de inställningar som redan finns
 *
 * Den läser bara. Inget ändras i Shopify eller databasen, inget mejl skickas och inga nycklar skrivs ut.
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const webb = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
if (existsSync(`${webb}/.env.local`)) process.loadEnvFile(`${webb}/.env.local`);

const vite = await createServer({ root: webb, configFile: false, logLevel: "error", server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom", optimizeDeps: { noDiscovery: true }, resolve: { alias: { "@": `${webb}/src` } } });
let stopp = 1;
try {
  const { koll } = await vite.ssrLoadModule("/koll/koll.ts");
  const svar = await koll(webb);
  console.log(`\n${svar.text}`);
  stopp = svar.stopp;
} finally { await vite.close(); }
process.exit(stopp ? 1 : 0);
