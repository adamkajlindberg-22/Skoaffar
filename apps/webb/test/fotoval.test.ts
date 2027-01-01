import { expect, test } from "vitest";
import { skapaFotoval } from "@/lib/fotoval";

const fil = (namn: string) => ({ name: namn }) as File;
/** Foton som blir klara när testet säger till. */
function langsam() {
  const klara = new Map<string, { ja: (v: string) => void; nej: (e: Error) => void }>();
  const val = skapaFotoval((f) => new Promise((ja, nej) => klara.set(f.name, { ja, nej })));
  return { val, klara };
}

test("ett tryck innan fotot är klart väntar in det, och fotot visas först", async () => {
  const { val, klara } = langsam(), ordning: string[] = [];
  const visat = val.gorKlart(fil("a")).then((f) => ordning.push(`visat ${f}`));
  const tryck = val.invanta(null).then((f) => ordning.push(`tryckt ${f}`));
  klara.get("a")!.ja("A");
  await Promise.all([visat, tryck]);
  expect(ordning).toEqual(["visat A", "tryckt A"]);
  expect(await val.invanta("A")).toBe("A");
});
test("det senaste fotot gäller, även om det första blir klart sist", async () => {
  const { val, klara } = langsam();
  const forsta = val.gorKlart(fil("a")), andra = val.gorKlart(fil("b"));
  const tryck = val.invanta(null);
  klara.get("b")!.ja("B");
  klara.get("a")!.ja("A");
  expect([await forsta, await andra, await tryck]).toEqual([null, "B", "B"]);
});
test("byts fotot medan trycket väntar används det nya", async () => {
  const { val, klara } = langsam();
  const forsta = val.gorKlart(fil("a")), tryck = val.invanta(null), andra = val.gorKlart(fil("b"));
  klara.get("a")!.ja("A");
  await forsta;
  klara.get("b")!.ja("B");
  expect([await andra, await tryck]).toEqual(["B", "B"]);
});
test("ett foto som inte går att läsa stoppar trycket, och sedan går det att försöka igen", async () => {
  const { val, klara } = langsam();
  const visat = val.gorKlart(fil("a")), tryck = val.invanta("gammalt");
  klara.get("a")!.nej(new Error("trasig"));
  await expect(visat).rejects.toThrow("trasig");
  expect(await tryck).toBeUndefined();
  expect(await val.invanta("gammalt")).toBe("gammalt");
});
test("utan foto är svaret null", async () => { expect(await langsam().val.invanta(null)).toBeNull(); });
