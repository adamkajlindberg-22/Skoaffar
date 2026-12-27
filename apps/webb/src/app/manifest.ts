import { farger } from "@kardua/design";
import type { MetadataRoute } from "next";

/** Gör att sajten går att spara på hemskärmen med egen ikon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kardua", short_name: "Kardua", description: "Skor som är kollade mot dina fötter innan du köper.",
    id: "/", start_url: "/", scope: "/", display: "standalone", background_color: farger.kalk, theme_color: farger.kalk, lang: "sv", categories: ["shopping"],
    icons: [
      { src: "/ikon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/ikon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/ikon-mask-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Skoröntgen", url: "/sv/skorontgen" },
      { name: "Fotpasset", url: "/sv/fotpasset" },
      { name: "Skohyllan", url: "/sv/skohyllan" },
    ],
  };
}
