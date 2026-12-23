"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { BATTLEGROUP_COOKIE } from "./default-battlegroup";

const oneYear = 60 * 60 * 24 * 365;

/** Keeps the battlegroup picked on this page, so that coming back to it shows the same one. */
export function RememberBattlegroup({ value }: { value: string }) {
  const pathname = usePathname();
  useEffect(() => {
    document.cookie = `${BATTLEGROUP_COOKIE}=${value}; path=${pathname}; max-age=${oneYear}; samesite=lax`;
  }, [pathname, value]);
  return null;
}
