/** What the app needs to know about the browser it runs in, worked out from what it says of itself. */

export type Platform = "ios" | "android" | "mac-safari" | "desktop";

export interface BrowserSignals {
  userAgent: string;
  /** iPadOS says it is a Mac: the touch points give it away. */
  maxTouchPoints: number;
  /** The app is running from the home screen or as an installed app. */
  standalone: boolean;
  /** Telegram adds objects to `window` in its own browser. */
  telegramBridge: boolean;
}

/** Browsers built into chat and social apps: they do not keep the sign-in and cannot install. */
export type InAppBrowser = "line" | "telegram" | "other";

export function detectPlatform({ userAgent, maxTouchPoints }: BrowserSignals): Platform {
  if (/iPhone|iPad|iPod/.test(userAgent)) return "ios";
  if (/Android/.test(userAgent)) return "android";
  if (/Macintosh/.test(userAgent)) {
    if (maxTouchPoints > 1) return "ios";
    if (/Version\/.*Safari\//.test(userAgent)) return "mac-safari";
  }
  return "desktop";
}

export function detectInAppBrowser(signals: BrowserSignals): InAppBrowser | null {
  const { userAgent, standalone, telegramBridge } = signals;
  // The installed app also looks like an embedded view (no "Safari/" on iOS).
  if (standalone) return null;
  if (/\bLine\//i.test(userAgent)) return "line";
  if (telegramBridge || /Telegram/i.test(userAgent)) return "telegram";
  if (/FBAN|FBAV|FB_IAB|Instagram|MicroMessenger|Snapchat|musical_ly|TikTok/i.test(userAgent)) {
    return "other";
  }
  const platform = detectPlatform(signals);
  // Android web views say "wv"; on iOS only a web view leaves out "Safari/".
  if (platform === "android" && /; wv\)/.test(userAgent)) return "other";
  if (platform === "ios" && !/Safari\//.test(userAgent)) return "other";
  return null;
}

/** LINE opens a link carrying this parameter in the phone's browser (developers.line.biz). */
export function withLineParameter(href: string): string {
  const url = new URL(href);
  url.searchParams.set("openExternalBrowser", "1");
  return url.toString();
}

/**
 * Address that asks the phone to open the page outside the current app: an intent on Android (the
 * default browser), Safari's own scheme on iOS. Neither is guaranteed, so "Copy link" stays.
 */
export function externalBrowserUrl(href: string, platform: Platform): string | null {
  const url = new URL(href);
  if (platform === "ios") return `x-safari-${url.href}`;
  if (platform !== "android") return null;
  const scheme = url.protocol.slice(0, -1);
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=${scheme};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
}

/** The signals of the running page. Browser only. */
export function readSignals(): BrowserSignals {
  const extra = window as unknown as Record<string, unknown>;
  return {
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone:
      window.matchMedia?.("(display-mode: standalone)").matches === true ||
      (navigator as { standalone?: boolean }).standalone === true,
    telegramBridge: ["TelegramWebview", "TelegramWebviewProxy", "TelegramWebviewProxyProto"].some(
      (name) => name in extra,
    ),
  };
}
