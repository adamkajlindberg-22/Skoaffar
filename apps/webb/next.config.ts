import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { fileURLToPath } from "node:url";

const oppen = process.env.KARDUA_OPPEN === "1";
const utveckling = process.env.NODE_ENV === "development";

/* Inline-skript behövs för att sidorna ska kunna ligga färdigbyggda. Allt annat är låst till vår egen domän. */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${utveckling ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://cdn.shopify.com",
  "media-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "frame-src https://www.youtube-nocookie.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://*.myshopify.com https://shopify.com",
  "object-src 'none'",
].join("; ");

const config: NextConfig = {
  /* Provbutiken byggs bredvid, så att den aldrig blandas ihop med det riktiga bygget. */
  distDir: process.env.KARDUA_BYGGMAPP || ".next",
  transpilePackages: ["@kardua/passform", "@kardua/design", "@kardua/shopify", "@kardua/texter"],
  turbopack: { root: fileURLToPath(new URL("../..", import.meta.url)) },
  poweredByHeader: false,
  agentRules: false,
  images: {
    /* AVIF i fyra tusen punkter tar tid att räkna. Under utveckling, i provbutiken och på GitHubs små maskiner räcker WebP. */
    formats: utveckling || process.env.CODESPACES === "true" || process.env.KARDUA_WEBP === "1" ? ["image/webp"] : ["image/avif", "image/webp"],
    qualities: [75, 86],
    deviceSizes: [390, 640, 828, 1080, 1290, 1640, 1920, 2560, 3840, 5120],
    imageSizes: [96, 160, 240, 320],
    minimumCacheTTL: 2678400,
    remotePatterns: [{ protocol: "https", hostname: "cdn.shopify.com" }],
  },
  async headers() {
    const alltid = [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self), payment=(self), xr-spatial-tracking=(self)" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      ...(oppen ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
    ];
    /* Next låter annars webbläsaren visa en gammal sida medan en ny hämtas, och Firefox gör det: en sko som kommit in igen stod kvar som slut. Webbläsaren ska fråga först. Servern har kvar sin egen kopia. */
    const fraga = [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }];
    const lange = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    return [
      { source: "/:path*", headers: alltid },
      { source: "/:sprak(sv|en)/:path*", headers: fraga },
      { source: "/api/skor/:path*", headers: fraga },
      { source: "/film/:path*", headers: lange },
      { source: "/slinga/:path*", headers: lange },
      { source: "/3d/:path*", headers: lange },
    ];
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(config);
