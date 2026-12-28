"use client";

import type { ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";

/** Den stora loggan avslutar startsidan. På andra sidor skulle den vara längre än själva sidan. */
export const Avslut = ({ children }: { children: ReactNode }) => (usePathname() === "/" ? children : null);
