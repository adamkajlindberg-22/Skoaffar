import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { horRop, ropa } from "../src/lib/ropa";

describe("ropet från en knapp till en ruta", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal("window", new EventTarget()); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("öppnar rutan som redan hör, en gång per tryck", () => {
    const gor = vi.fn();
    const sluta = horRop("kardua:sok", gor);
    ropa("kardua:sok");
    ropa("kardua:sok");
    expect(gor).toHaveBeenCalledTimes(2);
    sluta();
  });
  it("väntar på rutan som inte har vaknat än", () => {
    const gor = vi.fn();
    ropa("kardua:golvet");
    vi.advanceTimersByTime(3000);
    const sluta = horRop("kardua:golvet", gor);
    expect(gor).toHaveBeenCalledTimes(1);
    sluta();
    const igen = vi.fn();
    horRop("kardua:golvet", igen)();
    expect(igen).not.toHaveBeenCalled();
  });
  it("öppnar inget som kunden redan har gett upp, och inget annat än det som ropades", () => {
    const gor = vi.fn();
    ropa("kardua:sok");
    horRop("kardua:golvet", gor)();
    vi.advanceTimersByTime(11_000);
    horRop("kardua:sok", gor)();
    expect(gor).not.toHaveBeenCalled();
  });
});
