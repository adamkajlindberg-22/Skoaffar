const steg = [240, 480, 720, 1080, 1440];

/** Shopify skalar bilden åt oss. Fasta steg gör att samma bild hämtas en gång och inte en gång per skärmstorlek. */
export function iBredd(url: string, bildpunkter: number): string {
  if (!/^https:\/\/cdn\.shopify\.com\//.test(url) || /[?&]width=/.test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}width=${steg.find((s) => s >= bildpunkter) ?? steg.at(-1)}`;
}
