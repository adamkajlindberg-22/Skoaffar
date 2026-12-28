import { expect, it } from "vitest";
import { exempelskor, lampan } from "../src";

it("lampan ligger på skon, både i hela fotot och när luften ovanför är kapad", () => {
  for (const sko of exempelskor) for (const kapad of [false, true]) {
    const { vila, granser } = lampan(sko, kapad);
    expect(vila.x).toBeGreaterThan(granser.x[0]);
    expect(vila.x).toBeLessThan(granser.x[1]);
    expect(vila.y, sko.handle).toBeGreaterThan(granser.y[0]);
    expect(vila.y, sko.handle).toBeLessThan(granser.y[1]);
    expect(granser.y[0]).toBeGreaterThanOrEqual(0);
  }
});

it("räcker längre upp på en stövel än på en låg sko", () => {
  const topp = (h: string) => lampan(exempelskor.find((s) => s.handle === h)!).granser.y[0];
  expect(topp("alle")).toBeLessThan(topp("station"));
  expect(topp("station")).toBeLessThan(topp("mote"));
});

it("alla skor går att se igenom, med lampan eller i 3D", () => {
  for (const s of exempelskor) expect(!!s.bilder.rontgen || !!s.modell, s.handle).toBe(true);
});
