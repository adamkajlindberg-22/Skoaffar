import { exempelskor } from "@kardua/shopify";
import { describe, expect, it } from "vitest";
import { sortenAv } from "@/lib/hylla";
import { snorad } from "@/lib/passa";

const bild = (n: string) => ({ bild: `/bilder/${n}-fri.webp` });

describe("sorten på en sko man själv har ställt på hyllan", () => {
  it("läses ur fotot", () => {
    expect([sortenAv(bild("premiar")), sortenAv(bild("varv")), sortenAv(bild("pol")), sortenAv(bild("omvag"))]).toEqual(["pump", "lopsko", "stovel", "sneaker"]);
    expect(sortenAv({ bild: "data:image/webp;base64,AAAA" })).toBeNull();
    expect(sortenAv({ bild: null })).toBeNull();
  });
  it("avgör om det finns snören, men skons egna uppgifter går före", () => {
    expect([snorad(bild("premiar"), undefined), snorad(bild("varv"), undefined), snorad(bild("foaje"), undefined), snorad(bild("mote"), undefined)]).toEqual([false, true, false, true]);
    expect(snorad({ bild: null }, undefined)).toBeNull();
    const backe = exempelskor.find((s) => s.handle === "backe")!;
    expect(snorad({ bild: null }, backe)).toBe(true);
    expect(snorad({ bild: null }, { ...backe, typ: "stovel", material: { ...backe.material, snoren: null } })).toBe(false);
  });
});
