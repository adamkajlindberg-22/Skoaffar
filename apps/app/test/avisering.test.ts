import { beforeEach, expect, it, vi } from "vitest";

const { bokade, lov, tryckt } = vi.hoisted(() => ({ tryckt: { svar: null as unknown }, bokade: new Map<string, { title: string; body: string }>(), lov: { granted: true } }));
const vanta = () => new Promise((f) => setTimeout(f, 0));
vi.mock("expo-notifications", () => ({
  setNotificationHandler: () => {},
  setNotificationChannelAsync: async () => null,
  AndroidImportance: { DEFAULT: 3 },
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  SchedulableTriggerInputTypes: { DATE: "date" },
  getPermissionsAsync: async () => ({ granted: lov.granted, canAskAgain: false }),
  getAllScheduledNotificationsAsync: async () => { await vanta(); return [...bokade.keys()].map((identifier) => ({ identifier })); },
  cancelScheduledNotificationAsync: async (id: string) => { await vanta(); bokade.delete(id); },
  getLastNotificationResponse: () => tryckt.svar,
  clearLastNotificationResponse: () => { tryckt.svar = null; },
  addNotificationResponseReceivedListener: () => ({ remove: () => {} }),
  scheduleNotificationAsync: async (n: { identifier: string; content: { title: string; body: string } }) => { await vanta(); bokade.set(n.identifier, n.content); },
}));
import { avbokaAviseringar, avbokaKlocka, avbokaRetur, bokaKlocka, bokaRetur, harRetur, lyssnaPaTryck, planeraAviseringar } from "@/lib/avisering";
import { returtid } from "@/lib/dagens";

const NU = new Date(2026, 11, 27, 5, 0);
beforeEach(() => { bokade.clear(); lov.granted = true; });

it("bokar 30 morgnar, och bara dagens har väder i texten", async () => {
  bokade.set("annat", { title: "", body: "" });
  await planeraAviseringar({ titel: "Regn från tolv.", text: "Ta Backe." }, NU);
  await planeraAviseringar({ titel: "Regn från tolv.", text: "Ta Backe." }, NU);
  expect(bokade.size).toBe(31);
  expect(bokade.get("dagens-2026-12-27")).toMatchObject({ title: "Regn från tolv.", body: "Ta Backe." });
  expect(bokade.get("dagens-2026-12-28")!.title).not.toContain("Regn");
});

it("bokar ingenting utan lov", async () => {
  lov.granted = false;
  await planeraAviseringar(null, NU);
  expect(bokade.size).toBe(0);
});

it("är tyst även om man stänger av mitt i en bokning", async () => {
  const bokning = planeraAviseringar(null, NU);
  await vanta();
  await vanta();
  const av = avbokaAviseringar();
  await Promise.all([bokning, av]);
  expect(bokade.size).toBe(0);
});

it("bokar äggklockan bara med lov, och morgonens aviseringar rör den inte", async () => {
  lov.granted = false;
  expect(await bokaKlocka(NU.getTime() + 600_000, { titel: "Klart", text: "Borsta" }, "id=a&gor=kram")).toBe(false);
  expect(bokade.size).toBe(0);
  lov.granted = true;
  expect(await bokaKlocka(NU.getTime() + 600_000, { titel: "Klart", text: "Borsta" }, "id=a&gor=kram")).toBe(true);
  await avbokaAviseringar();
  expect([...bokade.keys()]).toEqual(["vard-klocka"]);
  await avbokaKlocka();
  expect(bokade.size).toBe(0);
});

it("påminner om öppet köp klockan nio tre dagar före, eller så snart det går", () => {
  expect(returtid("2027-01-09", NU)).toEqual(new Date(2027, 0, 6, 9));
  expect(returtid("2026-12-28", NU)).toEqual(new Date(2026, 11, 27, 9));
  expect(returtid("2026-12-27", new Date(2026, 11, 27, 10))).toBeNull();
});

it("påminnelsen finns kvar när morgonens aviseringar stängs av, och går att ta bort", async () => {
  const sista = `${new Date().getFullYear() + 1}-12-30`;
  lov.granted = false;
  expect(await bokaRetur("abc-1", sista, { titel: "Sista dagen", text: "I sin kartong" })).toBe(false);
  lov.granted = true;
  expect(await bokaRetur("abc-1", sista, { titel: "Sista dagen", text: "I sin kartong" })).toBe(true);
  await avbokaAviseringar();
  expect(await harRetur("abc-1")).toBe(true);
  expect(await harRetur("abc-2")).toBe(false);
  await avbokaRetur("abc-1");
  expect(await harRetur("abc-1")).toBe(false);
});

it("öppnar skon från aviseringen, även en som lades på hyllan på sajten, men aldrig något utanför appen", () => {
  const oppnat = (vag: string) => {
    const oppna = vi.fn();
    tryckt.svar = { notification: { request: { content: { data: { vag } } } } };
    lyssnaPaTryck(oppna)();
    return oppna.mock.calls.length === 1;
  };
  expect(["/hyllan/mb3k1x-a8f2kq01", "/hyllan/0f8fad5b-d9cb-469f-a165-70867728950e", "/hyllan/dagens", "/hyllan/vard?id=a"].map(oppnat)).toEqual([true, true, true, true]);
  expect(["https://ond.invalid", "/hyllan/../konto", "/hyllan/-", "/hyllan/a b-c"].map(oppnat)).toEqual([false, false, false, false]);
});
