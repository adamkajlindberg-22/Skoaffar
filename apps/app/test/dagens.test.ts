import { describe, expect, it } from "vitest";
import { egetVader, planeraMorgnar, vadernyckel, valjDagens } from "@/lib/dagens";
import { parrad, vaderrad } from "@/lib/dagenstext";
import { idag } from "@/lib/datum";
import { angraTaPa, kundforrad, laggPaHyllan, taPa, type Hyllsko } from "@/lib/kund";

const DAG = "2026-12-27";
const sko = (id: string, o: Partial<Hyllsko> = {}): Hyllsko => ({ id, handle: null, namn: id, foto: null, eu: 42, pris: null, material: "lader", vader: ["torrt"], burna: [], vardad: null, paVag: false, tillagd: "2026-01-01", ...o });

describe("dagens par", () => {
  const hylla = [sko("sneaker"), sko("kanga", { vader: ["regn", "slask"] }), sko("stovel", { vader: ["regn"], burna: ["2026-12-26"] })];
  it("tar ett par som klarar vädret", () => {
    expect(valjDagens(hylla, "regn", DAG)).toMatchObject({ sko: { vader: expect.arrayContaining(["regn"]) }, tagen: false, fler: true });
    expect(valjDagens(hylla, "torrt", DAG)).toMatchObject({ sko: { id: "sneaker" }, fler: true });
    expect(valjDagens(hylla.slice(0, 2), "slask", DAG)).toMatchObject({ sko: { id: "kanga" }, fler: false });
  });
  it("har inget svar när hyllan saknar rätt par", () => {
    const val = valjDagens([sko("sneaker")], "slask", DAG);
    expect(val.sko).toBeNull();
    expect(parrad(val)).not.toBe("");
  });
  it("står fast vid paret man redan tagit på sig", () => {
    expect(valjDagens([sko("sneaker", { burna: [DAG] }), ...hylla.slice(1)], "regn", DAG)).toMatchObject({ sko: { id: "sneaker" }, tagen: true });
  });
  it("bläddrar vidare och börjar om", () => {
    const forst = valjDagens(hylla, "regn", DAG).sko!.id;
    const sedan = valjDagens(hylla, "regn", DAG, [forst]).sko!.id;
    expect(sedan).not.toBe(forst);
    expect(valjDagens(hylla, "regn", DAG, [forst, sedan]).sko!.id).toBe(forst);
  });
});

it("säger när vädret börjar, om det inte redan gör det", () => {
  expect(vadernyckel({ lage: "regn", fran: 12 })).toEqual({ nyckel: "dagens.regnFran", tim: 12 });
  expect(vadernyckel({ lage: "regn", fran: 8 }).tim).toBeNull();
  expect(vaderrad({ lage: "regn", fran: 12 })).toBe("Regn från tolv.");
  expect(egetVader("slask")).toEqual({ lage: "slask", fran: null, grader: null, timmar: null });
});

describe("klockan sju", () => {
  it("börjar i dag före sju och i morgon efter", () => {
    expect(idag(planeraMorgnar(new Date(2026, 11, 27, 6, 59))[0])).toBe("2026-12-27");
    expect(idag(planeraMorgnar(new Date(2026, 11, 27, 7, 0))[0])).toBe("2026-12-28");
  });
  it("är alltid sju på klockan, även när den ställs om", () => {
    for (const start of [new Date(2026, 2, 20, 12), new Date(2026, 9, 15, 12)]) {
      const m = planeraMorgnar(start);
      expect(m).toHaveLength(30);
      expect(m.every((d) => d.getHours() === 7 && d.getMinutes() === 0)).toBe(true);
      expect(new Set(m.map((d) => idag(d))).size).toBe(30);
    }
  });
});

it("räknar ett par om dagen och går att ångra", () => {
  const id = laggPaHyllan({ namn: "Backe" });
  const burna = () => kundforrad.las().hylla.find((s) => s.id === id)!.burna;
  taPa(id, DAG);
  taPa(id, DAG);
  expect(burna()).toEqual([DAG]);
  angraTaPa(id, DAG);
  expect(burna()).toEqual([]);
});
