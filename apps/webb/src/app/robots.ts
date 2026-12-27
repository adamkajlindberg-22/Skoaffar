import type { MetadataRoute } from "next";

/** Allt är stängt för sökmotorer tills KARDUA_OPPEN är 1. */
export default function robots(): MetadataRoute.Robots {
  if (process.env.KARDUA_OPPEN !== "1") return { rules: { userAgent: "*", disallow: "/" } };
  const adress = process.env.KARDUA_ADRESS ?? "";
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/*/konto", "/*/account", "/*/varukorg", "/*/cart", "/*/tack", "/*/thank-you"] }, sitemap: `${adress}/sitemap.xml` };
}
