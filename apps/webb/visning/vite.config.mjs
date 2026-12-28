import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { media, pages, ut } from "./media.mjs";

const har = (fil) => fileURLToPath(new URL(fil, import.meta.url));

export default defineConfig(async () => {
  const bilder = await media();
  /* På GitHub Pages får koden ett eget namn för varje version, så att en gammal fil i webbläsaren aldrig blandas med en ny. */
  const namn = pages ? "kod/[name]-[hash]" : "kod/[name]";
  if (pages) await rm(`${ut}kod`, { recursive: true, force: true });
  return {
    root: har("."),
    base: "./",
    publicDir: false,
    logLevel: "warn",
    define: {
      __BILDER__: JSON.stringify(bilder),
      "process.env": "({})",
      "process.env.NODE_ENV": '"production"',
    },
    resolve: {
      alias: [
        { find: /^@\/i18n\/navigation$/, replacement: har("vag.tsx") },
        { find: /^@\/lib\/skrivfraga$/, replacement: har("vag.tsx") },
        { find: /^@\/lib\/sparafil$/, replacement: har("sparafil.ts") },
        ...(pages ? [] : [{ find: /^@\/lib\/filmformat$/, replacement: har("filmformat.ts") }]),
        { find: /^@\/komponenter\/Texter$/, replacement: har("Texter.tsx") },
        { find: /^next\/image$/, replacement: har("next-image.tsx") },
        { find: /^next\/navigation$/, replacement: har("next-navigation.ts") },
        { find: /^next-intl\/server$/, replacement: har("next-intl-server.ts") },
        { find: /^server-only$/, replacement: har("../test/tom.ts") },
        { find: /^@\//, replacement: har("../src/") },
      ],
    },
    /* Sidan ligger inte i roten av sin adress, så bilder och filmer hämtas bredvid den. */
    plugins: [{
      name: "kardua-adresser",
      enforce: "pre",
      transform: (kod, id) => (/node_modules/.test(id) || !/\.tsx?$/.test(id) ? null : { code: kod.replace(/^"use client";/, "").replace(/(["'`])\/(bilder|film|slinga|3d|matt)\//g, "$1$2/"), map: null }),
      /* På GitHub Pages kan vem som helst öppna sidan. Den ska inte hamna i Google förrän butiken är på riktigt. */
      transformIndexHtml: (html) => (pages ? html.replace(/<meta name="claude:search"[^>]*>/, '<meta name="robots" content="noindex">') : html),
    }],
    build: {
      outDir: ut,
      emptyOutDir: false,
      target: "esnext",
      cssMinify: false,
      cssCodeSplit: false,
      assetsInlineLimit: 0,
      modulePreload: { polyfill: false },
      rolldownOptions: { output: { entryFileNames: `${namn}.js`, chunkFileNames: `${namn}.js`, assetFileNames: `${namn}[extname]`, manualChunks: (id) => (/three|lib\/(tre|stall|varm)\.ts/.test(id) ? "tre" : /src\/(app|butik|verktyg|text|innehall)\//.test(id) && !/locale\]\/page\.tsx/.test(id) ? "sidor" : undefined) } },
    },
  };
});
