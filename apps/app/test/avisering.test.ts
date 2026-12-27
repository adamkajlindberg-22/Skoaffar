import { beforeEach, expect, it, vi } from "vitest";

const { bokade, lov } = vi.hoisted(() => ({ bokade: new Map<string, { title: string; body: string }>(), lov: { granted: true } }));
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
  scheduleNotificationAsync: async (n: { identifier: string; content: { title: string; body: string } }) => { await vanta(); bokade.set(n.identifier, n.content); },
}));
import { avbokaAviseringar, avbokaKlocka, bokaKlocka, planeraAviseringar } from "@/lib/avisering";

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
