"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False in the server-rendered page, true once React listens to it. A control whose value lives in
 * React state stays disabled until then. Anything mounted later, like a dialog, is ready at once.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
