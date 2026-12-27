import type { Texter } from "@kardua/texter";
import type { Sprakkod } from "./routing";

declare module "next-intl" {
  interface AppConfig {
    Locale: Sprakkod;
    Messages: Texter;
  }
}
