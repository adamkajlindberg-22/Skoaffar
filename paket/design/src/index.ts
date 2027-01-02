export * from "./banor";

export const farger = {
  kalk: "#F6F7F5", skugga: "#DDE1EB", patio: "#2342E0", natt: "#050F33", dis: "#4A5474", sken: "#A9C4FF",
  lader: "#9C4A17", fel: "#A3182F", djup: "#0A1C5C", linje: "#B9C0D2", ram: "#7A839E", hud: "#C9D3EA", vit: "#FFFFFF",
} as const;

export const rorelse = { knapp: 140, delad: 420, rontgen: 480, snore: 700, kurva: [0.2, 0.7, 0.1, 1] } as const;

/** Appen kan inte läsa ett variabelt typsnitts breddaxel, så den har fasta snitt ur samma fil. */
export const appsnitt = {
  hero: "Kardua-Hero", rubrik: "Kardua-Rubrik", brod: "Kardua-Brod", knapp: "Kardua-Knapp", stark: "Kardua-Stark", hylla: "Kardua-Hylla",
  siffraSmal: "Kardua-SiffraSmal", siffraNormal: "Kardua-SiffraNormal", siffraBred: "Kardua-SiffraBred",
} as const;
