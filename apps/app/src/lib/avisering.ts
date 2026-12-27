import * as Notifications from "expo-notifications";
import { planeraMorgnar } from "./dagens";
import { idag } from "./datum";
import { t } from "./texter";

const KANAL = "dagens-skor";
const VAG = "/hyllan/dagens";
const KLOCKA = "vard-klocka";
const VARD = "/hyllan/vard?";
export type Vag = typeof VAG | `${typeof VARD}${string}`;
const id = (d: Date) => `dagens-${idag(d)}`;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

export type Lov = "ja" | "nej" | "fraga";
const tolka = (s: Notifications.NotificationPermissionsStatus): Lov => {
  const provisorisk = s.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  return s.granted || provisorisk ? "ja" : s.canAskAgain ? "fraga" : "nej";
};
export const harLov = async (): Promise<Lov> => tolka(await Notifications.getPermissionsAsync());

/** Frågar om lov först när kunden själv slår på det. */
export async function beOmLov(): Promise<Lov> {
  /* Android visar inte frågan förrän appen har en kanal. */
  await Notifications.setNotificationChannelAsync(KANAL, { name: t("dagens.titel"), importance: Notifications.AndroidImportance.DEFAULT });
  const nu = await harLov();
  return nu === "fraga" ? tolka(await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: false } })) : nu;
}

/* Ett jobb i taget. Annars kan en bokning som redan är i gång hinna boka vidare efter att kunden stängt av. */
let ko: Promise<unknown> = Promise.resolve();
const iTur = (jobb: () => Promise<void>): Promise<void> => {
  const klart = ko.then(jobb);
  ko = klart.catch(() => {});
  return klart;
};

async function avboka(): Promise<void> {
  const alla = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(alla.filter((n) => n.identifier.startsWith("dagens-")).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}
export const avbokaAviseringar = (): Promise<void> => iTur(avboka);

/**
 * Bokar klockan sju de närmaste 30 morgnarna. Varje gång appen öppnas flyttas de fram, och öppnas den inte på en månad tystnar den.
 * Bara dagens avisering kan ha väder i texten, resten vet inte hur det blir.
 */
export const planeraAviseringar = (dagens: { titel: string; text: string } | null, nu = new Date()): Promise<void> => iTur(() => planera(dagens, nu));

async function planera(dagens: { titel: string; text: string } | null, nu: Date): Promise<void> {
  if ((await harLov()) !== "ja") return;
  await avboka();
  for (const date of planeraMorgnar(nu)) {
    const idagen = idag(date) === idag(nu) ? dagens : null;
    await Notifications.scheduleNotificationAsync({
      identifier: id(date),
      content: { title: idagen?.titel ?? t("dagens.titel"), body: idagen?.text ?? t("app.avisering.text"), data: { vag: VAG } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: KANAL },
    });
  }
}

/** Äggklockan i skovården. Svarar om aviseringen är bokad, så att sidan aldrig lovar mer än den håller. */
export async function bokaKlocka(slutar: number, text: { titel: string; text: string }, sok: string): Promise<boolean> {
  if ((await beOmLov()) !== "ja") return false;
  await Notifications.scheduleNotificationAsync({
    identifier: KLOCKA,
    content: { title: text.titel, body: text.text, data: { vag: `${VARD}${sok}` } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: slutar, channelId: KANAL },
  });
  return true;
}
export const avbokaKlocka = () => Notifications.cancelScheduledNotificationAsync(KLOCKA);

const arVag = (v: unknown): v is Vag => typeof v === "string" && (v === VAG || v.startsWith(VARD));

/** Trycket på aviseringen öppnar Dagens skor eller guiden med klockan, även när appen var helt stängd. */
export function lyssnaPaTryck(oppna: (vag: Vag) => void): () => void {
  const ta = (svar: Notifications.NotificationResponse | null) => {
    const vag = svar?.notification.request.content.data?.vag;
    if (!arVag(vag)) return;
    Notifications.clearLastNotificationResponse();
    oppna(vag);
  };
  ta(Notifications.getLastNotificationResponse());
  const lyssnare = Notifications.addNotificationResponseReceivedListener(ta);
  return () => lyssnare.remove();
}
