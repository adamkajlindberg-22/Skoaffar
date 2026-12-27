import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { laddaForraden } from "./forrad";
import { kundforrad } from "./kund";
import { uppdateraMorgonen } from "./morgon";
import { adress } from "./server";
import { hamtaVader } from "./vader";

const JOBB = "dagens-skor";

/* Måste definieras när filen läses in, inte i en komponent: telefonen kan starta jobbet utan att visa appen. */
if (process.env.EXPO_OS !== "web") {
  TaskManager.defineTask(JOBB, async () => {
    try {
      await laddaForraden();
      const { stad } = kundforrad.las();
      if (stad) await hamtaVader(stad);
      await uppdateraMorgonen();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

/** Ber telefonen läsa vädret i bakgrunden några gånger om dygnet. Behövs bara när det finns en server och en vald stad. */
export async function stallInBakgrund(): Promise<void> {
  if (process.env.EXPO_OS === "web") return;
  try {
    const behovs = !!adress && !!kundforrad.las().stad;
    const finns = await TaskManager.isTaskRegisteredAsync(JOBB);
    if (behovs && !finns) await BackgroundTask.registerTaskAsync(JOBB, { minimumInterval: 180 });
    if (!behovs && finns) await BackgroundTask.unregisterTaskAsync(JOBB);
  } catch {}
}
