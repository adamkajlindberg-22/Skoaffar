import { beforeEach, expect, it, vi } from "vitest";
import "./telefon";

type Ropen = { onComplete: () => void; onFail: () => void; onDismiss: () => void };
const { kit, visat } = vi.hoisted(() => {
  const visat = { ropen: null as unknown, installt: null as unknown, finns: true };
  return { visat, kit: { CheckoutAppearanceType: { storefront: "storefront" }, ShopifyCheckout: class { setConfig = async (k: unknown) => { visat.installt = k; }; present = (_: string, r: unknown) => { visat.ropen = r; }; } } };
});
vi.mock("@/lib/kassadel", () => ({ kassadelen: () => { if (!visat.finns) throw new Error("finns inte"); return kit; } }));
vi.mock("expo-web-browser", () => ({ openBrowserAsync: async () => ({ type: "dismiss" }) }));
import { oppnaKassa } from "@/lib/kassa";

const vanta = () => new Promise((f) => setTimeout(f, 0));
const svar = (betald = false) => ({ kopt: vi.fn(), klart: vi.fn(), stangd: vi.fn(), betald: vi.fn(async () => betald) });
const oppna = async (s: ReturnType<typeof svar>) => { await oppnaKassa("https://butik.invalid/kassa", s); return visat.ropen as Ropen; };
beforeEach(() => { visat.finns = true; });

it("låter Shopifys kvitto ligga kvar tills kunden stänger det", async () => {
  const s = svar(), kassa = await oppna(s);
  kassa.onComplete();
  expect([s.kopt.mock.calls.length, s.klart.mock.calls.length]).toEqual([1, 0]);
  kassa.onDismiss();
  await vanta();
  expect([s.kopt.mock.calls.length, s.klart.mock.calls.length, s.stangd.mock.calls.length]).toEqual([1, 1, 0]);
  expect(visat.installt).toMatchObject({ title: "Kassan", telemetry: false, allowedMessageOrigins: ["https://butik.invalid"] });
});
it("frågar servern när kassan stängs utan besked", async () => {
  const s = svar(true), kassa = await oppna(s);
  kassa.onDismiss();
  await vanta();
  expect([s.kopt.mock.calls.length, s.klart.mock.calls.length]).toEqual([1, 1]);
});
it("säger till när kassan inte gick att visa, men inte när kunden bara stänger den", async () => {
  const angrade = svar();
  (await oppna(angrade)).onDismiss();
  await vanta();
  expect([angrade.klart.mock.calls.length, angrade.stangd.mock.calls.length]).toEqual([0, 0]);
  const trasig = svar(), kassa = await oppna(trasig);
  kassa.onFail();
  kassa.onDismiss();
  await vanta();
  expect([trasig.klart.mock.calls.length, trasig.stangd.mock.calls.length]).toEqual([0, 1]);
});
it("använder telefonens webbläsare när den inbyggda kassan saknas", async () => {
  visat.finns = false;
  const s = svar(true);
  await oppnaKassa("https://butik.invalid/kassa", s);
  expect([s.kopt.mock.calls.length, s.klart.mock.calls.length]).toEqual([1, 1]);
});
