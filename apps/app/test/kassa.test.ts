import { beforeEach, expect, it, vi } from "vitest";
import "./telefon";

type Ropen = { onComplete: () => void; onFail: (h: { error: { code: string } }) => void; onDismiss: () => void };
const { kit, visat } = vi.hoisted(() => {
  const visat = { ropen: null as unknown, installt: null as unknown, finns: true, stangda: 0, webben: 0, webbenFinns: true };
  return { visat, kit: { CheckoutAppearanceType: { storefront: "storefront" }, CheckoutErrorCode: { sdkError: "sdk_error", unknown: "unknown", webViewNotSupported: "webview_not_supported", webContentProcessTerminated: "web_content_process_terminated", networkError: "network_error", cartExpired: "cart_expired" }, ShopifyCheckout: class { setConfig = async (k: unknown) => { visat.installt = k; }; present = (_: string, r: unknown) => { visat.ropen = r; }; dismiss = () => { visat.stangda++; }; } } };
});
vi.mock("@/lib/kassadel", () => ({ kassadelen: () => { if (!visat.finns) throw new Error("finns inte"); return kit; } }));
vi.mock("@/lib/webblasare", () => ({ slutaLyssna: () => {}, oppnaIWebben: async (_: string, tillbaka: () => Promise<boolean>) => { visat.webben++; if (!visat.webbenFinns) throw new Error("ingen webbläsare"); await tillbaka(); } }));
import { oppnaKassa } from "@/lib/kassa";

const vanta = () => new Promise((f) => setTimeout(f, 0));
const svar = (betald = false) => ({ kopt: vi.fn(), klart: vi.fn(), stangd: vi.fn(), betald: vi.fn(async () => betald) });
const oppna = async (s: ReturnType<typeof svar>) => { await oppnaKassa("https://butik.invalid/kassa", s); return visat.ropen as Ropen; };
beforeEach(() => { vi.spyOn(console, "error").mockImplementation(() => {}); visat.webbenFinns = true; visat.finns = true; visat.stangda = 0; visat.webben = 0; });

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
  /* Utan nät hjälper det inte att prova webbläsaren. Ytan stängs och korgen säger vad som hände. */
  const trasig = svar(), kassa = await oppna(trasig);
  kassa.onFail({ error: { code: "network_error" } });
  await vanta();
  expect([trasig.klart.mock.calls.length, trasig.stangd.mock.calls.length, visat.stangda, visat.webben]).toEqual([0, 1, 1, 0]);
});
it("går vidare till telefonens webbläsare när den inbyggda kassan inte klarar sidan", async () => {
  vi.useFakeTimers();
  try {
    const s = svar(true), kassa = await oppna(s);
    kassa.onFail({ error: { code: "sdk_error" } });
    expect([visat.stangda, visat.webben]).toEqual([1, 0]);
    await vi.advanceTimersByTimeAsync(1200);
    expect([visat.webben, s.kopt.mock.calls.length, s.klart.mock.calls.length, s.stangd.mock.calls.length]).toEqual([1, 1, 1, 0]);
  } finally { vi.useRealTimers(); }
});
it("säger till i korgen när varken kassan eller webbläsaren går att öppna", async () => {
  vi.useFakeTimers();
  try {
    visat.webbenFinns = false;
    const s = svar(), kassa = await oppna(s);
    kassa.onFail({ error: { code: "unknown" } });
    await vi.advanceTimersByTimeAsync(1200);
    expect([visat.webben, s.stangd.mock.calls.length, s.klart.mock.calls.length]).toEqual([1, 1, 0]);
  } finally { vi.useRealTimers(); }
});
it("låter kvittot ligga kvar om något går fel efter köpet", async () => {
  const s = svar(), kassa = await oppna(s);
  kassa.onComplete();
  kassa.onFail({ error: { code: "unknown" } });
  await vanta();
  expect([visat.stangda, visat.webben, s.stangd.mock.calls.length]).toEqual([0, 0, 0]);
});
it("använder telefonens webbläsare när den inbyggda kassan saknas", async () => {
  visat.finns = false;
  const s = svar(true);
  await oppnaKassa("https://butik.invalid/kassa", s);
  expect([s.kopt.mock.calls.length, s.klart.mock.calls.length]).toEqual([1, 1]);
});
