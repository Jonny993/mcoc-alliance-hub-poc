"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { logVisit } from "./actions";

/**
 * Tells the server which page the person opened. It runs when the page changes and never on a
 * timer, so an idle open tab costs nothing and the database can go to sleep. Done in the browser
 * because only real visits count: the server also sees the links the router loads ahead of time.
 */
export function VisitTracker() {
  const pathname = usePathname();
  useEffect(() => {
    void logVisit(pathname);
  }, [pathname]);
  return null;
}
