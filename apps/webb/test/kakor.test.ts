import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "../src/innehall/en";
import { sv } from "../src/innehall/sv";

const rot = join(__dirname, "../src");
const filer = readdirSync(rot, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f) && !f.startsWith("innehall"));
const kod = filer.map((f) => readFileSync(join(rot, f), "utf8")).join("\n");

describe("sidan om kakor", () => {
  const kakor = [...new Set([...kod.matchAll(/"(kardua_\w+)"/g)].map((m) => m[1]!))];
  it("koden sätter de kakor vi tror", () => expect(kakor.length).toBeGreaterThanOrEqual(6));
  it.each([["svenska", sv], ["engelska", en]] as const)("nämner varje kaka som koden sätter, på %s", (_, innehall) => {
    const text = JSON.stringify(innehall.sidor.kakor);
    expect(kakor.filter((k) => !new RegExp(`\\b${k}\\b`).test(text))).toEqual([]);
  });
});
