import { lasPlagg, type Plagg } from "@kardua/shopify";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { Valtfoto } from "./foto";
import { franBas64, lasPng, mitten } from "./png";

export interface Lastfarg { plagg: Plagg; /** Färgen till tygprovet och byxorna i fotot. */ ton: string }

/* Tyg i ett foto är oftast lite mörkare än i dagsljus. Samma lyft som på sajten. */
const lyft = (v: number) => Math.round(Math.min(245, v * 1.12 + 4));
export const tolka = (rgb: readonly [number, number, number]): Lastfarg => ({ plagg: lasPlagg(...rgb), ton: `rgb(${rgb.map(lyft).join(", ")})` });

/** Läser färgen i en liten ruta runt punkten kunden tryckte på. Allt sker i telefonen, och inget sparas. */
export async function lasFarg({ uri, bredd, hojd }: Valtfoto, x: number, y: number): Promise<Lastfarg> {
  const sida = Math.max(8, Math.round(Math.min(bredd, hojd) * 0.04));
  const fran = (p: number, hela: number) => Math.round(Math.min(hela - sida, Math.max(0, p * hela - sida / 2)));
  const arbete = ImageManipulator.manipulate(uri).crop({ originX: fran(x, bredd), originY: fran(y, hojd), width: sida, height: sida }).resize({ width: 16, height: 16 });
  const { base64 } = await (await arbete.renderAsync()).saveAsync({ format: SaveFormat.PNG, base64: true });
  const punkter = base64 ? lasPng(franBas64(base64)) : null;
  if (!punkter?.length) throw new Error("Fotot gick inte att läsa.");
  return tolka(mitten(punkter));
}
