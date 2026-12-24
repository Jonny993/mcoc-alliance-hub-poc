"use client";

import { useSyncExternalStore } from "react";

import {
  detectInAppBrowser,
  detectPlatform,
  readSignals,
  type InAppBrowser,
  type Platform,
} from "./browser";
import { ASKED_STORAGE_KEY, INSTALL_CHANGE_EVENT, INSTALL_PROMPT_KEY } from "./install-script";

/** The install offer of Chrome and Edge. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface InstallState {
  platform: Platform;
  inApp: InAppBrowser | null;
  /** Running as the installed app. */
  standalone: boolean;
  /** The browser can install with one tap. */
  native: boolean;
  /** This device has already been asked once. */
  asked: boolean;
}

/** A way to install exists. In a browser tab it is always worth offering. */
export function canOfferInstall(state: InstallState): boolean {
  if (state.standalone) return false;
  // Elsewhere (desktop Firefox, or Chrome with the app already installed) there is nothing to do.
  return state.native || state.platform !== "desktop";
}

const promptHolder = () => window as unknown as Record<string, InstallPromptEvent | null>;

function stored(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

let cache: { key: string; state: InstallState } | undefined;

function snapshot(): InstallState {
  const signals = readSignals();
  const state: InstallState = {
    platform: detectPlatform(signals),
    inApp: detectInAppBrowser(signals),
    standalone: signals.standalone,
    native: Boolean(promptHolder()[INSTALL_PROMPT_KEY]),
    asked: stored(ASKED_STORAGE_KEY),
  };
  const key = JSON.stringify(state);
  if (cache?.key !== key) cache = { key, state };
  return cache.state;
}

function subscribe(listener: () => void) {
  window.addEventListener(INSTALL_CHANGE_EVENT, listener);
  return () => window.removeEventListener(INSTALL_CHANGE_EVENT, listener);
}

/** Null on the server and during hydration: only the browser knows. */
export function useInstallState(): InstallState | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}

export function markAsked() {
  try {
    localStorage.setItem(ASKED_STORAGE_KEY, "1");
  } catch {
    // Private mode: it may ask again after a reload.
  }
  window.dispatchEvent(new Event(INSTALL_CHANGE_EVENT));
}

/** Shows the browser's own install dialog. The offer can be used only once. */
export async function promptInstall(): Promise<boolean> {
  const event = promptHolder()[INSTALL_PROMPT_KEY];
  if (!event) return false;
  promptHolder()[INSTALL_PROMPT_KEY] = null;
  const { outcome } = await event.prompt();
  window.dispatchEvent(new Event(INSTALL_CHANGE_EVENT));
  return outcome === "accepted";
}
