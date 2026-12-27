import type { Widgettext } from "@/widget/typer";

/** Skriver dagens par till hemskärmen. I Expo Go saknas den inbyggda delen, och då händer ingenting. */
export function uppdateraWidget(nu: Widgettext, imorgon: Widgettext): void {
  try {
    const { DagensSkor } = require("@/widget/DagensSkor") as typeof import("@/widget/DagensSkor");
    if (!DagensSkor) return;
    if (process.env.EXPO_OS === "ios") {
      /* Efter midnatt gäller inte gårdagens väder. Då ber widgeten kunden öppna appen. */
      const midnatt = new Date();
      midnatt.setHours(24, 0, 0, 0);
      DagensSkor.updateTimeline([{ date: new Date(), props: nu }, { date: midnatt, props: imorgon }]);
    } else DagensSkor.updateSnapshot(nu);
  } catch {}
}
