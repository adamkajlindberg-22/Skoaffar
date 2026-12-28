import { exempelskor, type Sko } from "@kardua/shopify";

/** Skon i startsidans film. Filmen visar hur en sko är byggd och säger aldrig vad den heter, för den säljs inte. */
export const filmsko = exempelskor.find((s) => s.handle === "omvag")!;

/** Skon som startsidan räknar på: helst en sneaker ur butiken med minst tre uppmätta storlekar. Finns ingen räknas det på filmens. */
export const matsko = (skor: readonly Sko[]): Sko => {
  const matta = skor.filter((s) => s.storlekar.filter((x) => x.matt).length >= 3);
  return matta.find((s) => s.typ === "sneaker" && s.storlekar.some((x) => x.eu === 42 && x.matt)) ?? matta[0] ?? filmsko;
};
