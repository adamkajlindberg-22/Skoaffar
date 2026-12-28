import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const mapp = (d: string) => new URL(`../${d}/`, import.meta.url);
const foton = new Set(readdirSync(mapp("public/bilder")));
const delade = new Set(readdirSync(mapp("public/delning")).map((f) => f.replace(/\.jpg$/, ".webp")));

describe("fotona i koden", () => {
  it("varje foto som nämns finns som fil, eller som bild för delade länkar", () => {
    const saknas: string[] = [];
    for (const f of readdirSync(mapp("src"), { recursive: true }) as string[]) {
      if (!/\.(tsx?|css)$/.test(f)) continue;
      for (const [, namn] of readFileSync(new URL(f, mapp("src")), "utf8").matchAll(/\/bilder\/([\w-]+\.webp)/g)) if (!foton.has(namn!) && !delade.has(namn!)) saknas.push(`${f}: ${namn}`);
    }
    expect(saknas).toEqual([]);
  });
});
