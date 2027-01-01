import { expect, it } from "vitest";
import { yttersta } from "@/lib/yttersta";

interface N { namn: string; getId: () => string | undefined; getParent: () => N | undefined }
const nav = (namn: string, id: string | undefined, over?: N): N => ({ namn, getId: () => id, getParent: () => over });

it("hittar skärmen ytterst i appen, var man än står", () => {
  const rot = nav("rot", "__root"), flikar = nav("flikar", "", rot), hyllan = nav("hyllan", "/(flikar)", flikar), packa = nav("packa", "/(flikar)/hyllan", hyllan);
  expect([packa, hyllan, flikar].map((n) => yttersta(n).namn)).toEqual(["flikar", "flikar", "flikar"]);
});
it("nöjer sig med skärmen själv när det inte finns något utanför", () => {
  expect(yttersta(nav("ensam", "__root")).namn).toBe("ensam");
});
