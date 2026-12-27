"use client";

import { useEffect } from "react";

import { keepRegistered, type PushConfig } from "./push-client";

/** Keeps a device that has push on registered, on every full load of the app. Shows nothing. */
export function KeepPush({ publicKey, userId, sessionKey }: PushConfig) {
  useEffect(() => {
    keepRegistered({ publicKey, userId, sessionKey }).catch((error: unknown) => {
      console.error("Push not renewed", error);
    });
  }, [publicKey, userId, sessionKey]);
  return null;
}
