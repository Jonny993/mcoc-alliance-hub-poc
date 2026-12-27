"use client";

import { readSignals, detectInAppBrowser, detectPlatform } from "@/features/install/browser";

import { removeSubscription, saveSubscription } from "./actions";
import type { SubscriptionInput } from "./subscription";

/** What the server tells a page about push. */
export interface PushConfig {
  /** Public VAPID key; null when push is not set up on this deployment. */
  publicKey: string | null;
  userId: string;
  /** Changes with every sign-in: the device must then be registered again. */
  sessionKey: string;
}

export type PushStatus =
  /** Not set up on the server. */
  | "unconfigured"
  /** iPhone and iPad: only the installed app can receive them. */
  | "needs-install"
  /** Opened on plain http, as a phone does with the development server: browsers allow no push. */
  | "insecure"
  | "unsupported"
  /** The person refused, or turned them off in the settings of the phone. */
  | "blocked"
  | "off"
  | "on";

const STORAGE_KEY = "mcoc-push";

/** What this device registered, so it can tell when to do it again. */
interface Registered {
  userId: string;
  sessionKey: string;
  publicKey: string;
}

function readRegistered(): Registered | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Registered | null;
  } catch {
    return null;
  }
}

function writeRegistered(value: Registered | null) {
  try {
    if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private mode: it registers again at the next visit.
  }
}

function supported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function readPushStatus(config: PushConfig): Promise<PushStatus> {
  if (!config.publicKey) return "unconfigured";
  const signals = readSignals();
  if (detectPlatform(signals) === "ios" && !signals.standalone) return "needs-install";
  if (!window.isSecureContext) return "insecure";
  if (!supported() || detectInAppBrowser(signals)) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission !== "granted") return "off";
  const registered = readRegistered();
  return registered?.userId === config.userId && (await currentSubscription()) ? "on" : "off";
}

async function register(config: PushConfig & { publicKey: string }): Promise<boolean> {
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const { pushManager } = await navigator.serviceWorker.ready;
  // One made with another key would be refused by the push service.
  const old = readRegistered();
  if (old?.publicKey !== config.publicKey)
    await (await pushManager.getSubscription())?.unsubscribe();
  const subscription = await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: config.publicKey,
  });
  const saved = await saveSubscription(subscription.toJSON() as SubscriptionInput);
  const { userId, sessionKey, publicKey } = config;
  if (saved) writeRegistered({ userId, sessionKey, publicKey });
  return saved;
}

/**
 * Turns push on for this device. Call it straight from a tap: Safari shows the question only then,
 * so nothing is awaited before asking.
 */
export async function turnOn(config: PushConfig): Promise<PushStatus | "failed"> {
  const { publicKey } = config;
  if (!publicKey) return "unconfigured";
  const permission = await Notification.requestPermission();
  if (permission === "denied") return "blocked";
  if (permission !== "granted") return "off";
  try {
    return (await register({ ...config, publicKey })) ? "on" : "failed";
  } catch (error) {
    console.error("Push not turned on", error);
    return "failed";
  }
}

export async function turnOff(): Promise<void> {
  writeRegistered(null);
  const subscription = await currentSubscription();
  if (!subscription) return;
  await removeSubscription(subscription.endpoint);
  await subscription.unsubscribe();
}

/** The address of this device, for a test. */
export async function deviceEndpoint(): Promise<string | undefined> {
  return (await currentSubscription())?.endpoint;
}

/**
 * Registers the device again when it was on for this account and something changed since: a new
 * sign-in, a new key, or a subscription the browser dropped. Never asks anything.
 */
export async function keepRegistered(config: PushConfig): Promise<void> {
  const { publicKey } = config;
  if (!publicKey || !supported() || Notification.permission !== "granted") return;
  const registered = readRegistered();
  if (registered?.userId !== config.userId) return;
  const same = registered.sessionKey === config.sessionKey && registered.publicKey === publicKey;
  if (same && (await currentSubscription())) return;
  await register({ ...config, publicKey });
}

/** At sign-out: this device must not show the notifications of who left. */
export async function leaveDevice(): Promise<void> {
  writeRegistered(null);
  if (!supported()) return;
  try {
    // The server forgets the device with the session: a slow browser must not hold the sign-out.
    await Promise.race([
      currentSubscription().then((subscription) => subscription?.unsubscribe()),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
    await navigator.clearAppBadge?.();
  } catch {
    // Nothing else to do: the server no longer sends here.
  }
}
