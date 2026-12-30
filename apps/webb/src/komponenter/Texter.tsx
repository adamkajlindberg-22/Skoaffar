import type { Texter as Alla } from "@kardua/texter";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";

type Del = keyof Alla;
const gemensamma: Del[] = ["gemensamt", "meny", "flikar", "passning", "korg", "sokning", "kategori", "pris", "skoval"];

/** Skickar bara de texter till webbläsaren som sidan behöver. */
export async function Texter({ namn = [], children }: { namn?: Del[]; children: ReactNode }) {
  const alla = (await getMessages()) as unknown as Alla;
  const messages = Object.fromEntries([...gemensamma, ...namn].map((n) => [n, alla[n]]));
  return <NextIntlClientProvider messages={messages as never}>{children}</NextIntlClientProvider>;
}
