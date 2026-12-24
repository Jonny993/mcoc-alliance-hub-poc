"use client";

import { useSyncExternalStore } from "react";

import {
  detectInAppBrowser,
  detectPlatform,
  readSignals,
  type InAppBrowser,
  type Platform,
} from "./browser";
import {
  ASKED_STORAGE_KEY,
  INSTALL_CHANGE_EVENT,
  INSTALL_PROMPT_KEY,
  INSTALLED_STORAGE_KEY,
} from "./install-script";

/** The install offer of Chrome and Edge. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface InstallState {
  platform: Platform;
  inApp: InAppBrowser | null;
  /** Running as the installed app. */
  standalone: boolean;
  /** Installed on this device, as far as the browser lets us know. */
  installed: boolean;
  /** The browser can install with one tap. */
  native: boolean;
  /** This device has already been asked once. */
  asked: boolean;
}

/** A way to install exists and there is a reason to show it. */
export function canOfferInstall(state: InstallState): boolean {
  if (state.standalone || state.installed) return false;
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

function remember(key: string, value: boolean) {
  try {
    if (value) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
  } catch {
    // Private mode: the choice lasts until the page is reloaded.
  }
  window.dispatchEvent(new Event(INSTALL_CHANGE_EVENT));
}

let cache: { key: string; state: InstallState } | undefined;

function snapshot(): InstallState {
  const signals = readSignals();
  const state: InstallState = {
    platform: detectPlatform(signals),
    inApp: detectInAppBrowser(signals),
    standalone: signals.standalone,
    installed: stored(INSTALLED_STORAGE_KEY),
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

export const markAsked = () => remember(ASKED_STORAGE_KEY, true);
export const markInstalled = (installed: boolean) => remember(INSTALLED_STORAGE_KEY, installed);

/** Shows the browser's own install dialog. The offer can be used only once. */
export async function promptInstall(): Promise<boolean> {
  const event = promptHolder()[INSTALL_PROMPT_KEY];
  if (!event) return false;
  promptHolder()[INSTALL_PROMPT_KEY] = null;
  const { outcome } = await event.prompt();
  if (outcome === "accepted") markInstalled(true);
  else window.dispatchEvent(new Event(INSTALL_CHANGE_EVENT));
  return outcome === "accepted";
}
