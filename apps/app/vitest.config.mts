import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const fran = (s: string) => fileURLToPath(new URL(s, import.meta.url));

/* Vitest kommer från rotens node_modules. Här testas bara ren logik, aldrig React Native. */
export default defineConfig({
  root: fran("."),
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${fran("./src")}/` },
      { find: /^@kardua\/([a-z]+)$/, replacement: `${fran("../../paket")}/$1/src/index.ts` },
    ],
  },
  test: { include: ["test/**/*.test.ts"], setupFiles: ["test/telefon.ts"], environment: "node" },
});
