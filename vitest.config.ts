import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./apps/webb/src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./apps/webb/test/tom.ts", import.meta.url)),
    },
  },
  test: {
    include: ["paket/**/*.test.ts", "apps/webb/test/**/*.test.ts"],
    environment: "node",
  },
});
