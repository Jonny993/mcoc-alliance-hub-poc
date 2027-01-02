"use client";

import { useEffect } from "react";

import { setRouteLoading } from "./route-loading-state";

/** Tells the menu that the loader of a section change is on screen, for as long as it is. */
export function LoadingSignal() {
  useEffect(() => {
    setRouteLoading(true);
    return () => setRouteLoading(false);
  }, []);
  return null;
}
