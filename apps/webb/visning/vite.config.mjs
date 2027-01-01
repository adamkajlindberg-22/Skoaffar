import { readFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import sv from "../../../paket/texter/sv.json" with { type: "json" };
import { media, pages, ut } from "./media.mjs";

/* Adressen på GitHub Pages står i byggets egna variabler. Bilden i ett delat meddelande måste ha hela adressen. */
const [agare, projekt] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
const hem = agare && projekt ? `https://${agare}.github.io/${projekt}/` : "./";
const delas = `<meta name="robots" content="noindex">
<meta property="og:site_name" content="Kardua">
<meta property="og:type" content="website">
<meta property="og:locale" content="sv_SE">
<meta property="og:url" content="${hem}">
<meta property="og:title" content="${sv.meta.titel}">
<meta property="og:description" content="${sv.meta.beskrivning}">
<meta property="og:image" content="${hem}delning.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`;

const har = (fil) => fileURLToPath(new URL(fil, import.meta.url));

/* Ikonerna får fasta namn, så att en sida som är sparad på hemskärmen hittar dem även efter en ny version. */
const ikonfiler = { "favicon.ico": "../src/app/favicon.ico", "apple-touch-icon.png": "../src/app/apple-icon.png", "ikon-192.png": "../public/ikon-192.png", "ikon-512.png": "../public/ikon-512.png", "ikon-mask-512.png": "../public/ikon-mask-512.png" };
const ikoner = `<link rel="icon" href="./favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">
<link rel="manifest" href="./kardua.webmanifest">
<meta name="apple-mobile-web-app-title" content="Kardua">
`;
const manifest = {
  name: "Kardua", short_name: "Kardua", description: sv.meta.beskrivning, lang: "sv", start_url: "./", scope: "./", display: "standalone", background_color: "#F6F7F5", theme_color: "#F6F7F5",
  icons: [
    { src: "ikon-192.png", sizes: "192x192", type: "image/png" }, { src: "ikon-512.png", sizes: "512x512", type: "image/png" },
    { src: "ikon-mask-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};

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
        { find: /^@\/lib\/server\/lagtavla$/, replacement: har("lagtavla.ts") },
        { find: /^@\/lib\/server\/bildslag$/, replacement: har("bildslag.ts") },
        { find: /^@\/lib\/sparafil$/, replacement: har("sparafil.ts") },
        ...(pages ? [] : [{ find: /^@\/lib\/filmformat$/, replacement: har("filmformat.ts") }]),
        { find: /^@\/komponenter\/Texter$/, replacement: har("Texter.tsx") },
        { find: /^next\/image$/, replacement: har("next-image.tsx") },
        { find: /^next\/navigation$/, replacement: har("next-navigation.ts") },
        { find: /^next\/cache$/, replacement: har("next-cache.ts") },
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
      transformIndexHtml: (html) => (pages ? html.replace(/<meta name="claude:search"[^>]*>/, delas).replace(/<title>[^<]*/, `<title>${sv.meta.titel}`) : html),
    }, {
      /* Läggs in efter att Vite har gått igenom sidans länkar, annars byter den namn på filerna. */
      name: "kardua-ikoner",
      transformIndexHtml: { order: "post", handler: (html) => (pages ? html.replace(/<link rel="icon"/, `${ikoner}$&`) : html) },
      async generateBundle() {
        if (!pages) return;
        for (const [fileName, fil] of Object.entries(ikonfiler)) this.emitFile({ type: "asset", fileName, source: await readFile(har(fil)) });
        this.emitFile({ type: "asset", fileName: "kardua.webmanifest", source: JSON.stringify(manifest) });
      },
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
