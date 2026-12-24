import { describe, expect, it } from "vitest";

import {
  detectInAppBrowser,
  detectPlatform,
  externalBrowserUrl,
  withLineParameter,
  type BrowserSignals,
} from "./browser";

const signals = (userAgent: string, more: Partial<BrowserSignals> = {}): BrowserSignals => ({
  userAgent,
  maxTouchPoints: 5,
  standalone: false,
  telegramBridge: false,
  ...more,
});

const iosSafari =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const iosWebView =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
const androidChrome =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Mobile Safari/537.36";
const androidWebView =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/141.0 Mobile Safari/537.36";
const desktop =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36";

describe("detectInAppBrowser", () => {
  it("leaves real browsers alone", () => {
    for (const userAgent of [iosSafari, androidChrome, desktop]) {
      expect(detectInAppBrowser(signals(userAgent))).toBeNull();
    }
  });

  it("recognises chat apps and web views", () => {
    expect(detectInAppBrowser(signals(`${iosSafari} Line/15.1.0`))).toBe("line");
    expect(detectInAppBrowser(signals(iosSafari, { telegramBridge: true }))).toBe("telegram");
    expect(detectInAppBrowser(signals(iosWebView))).toBe("other");
    expect(detectInAppBrowser(signals(androidWebView))).toBe("other");
  });

  it("never takes the installed app for a web view", () => {
    expect(detectInAppBrowser(signals(iosWebView, { standalone: true }))).toBeNull();
  });
});

describe("detectPlatform", () => {
  it("tells iPad from Mac by touch", () => {
    const mac =
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
    expect(detectPlatform(signals(mac))).toBe("ios");
    expect(detectPlatform(signals(mac, { maxTouchPoints: 0 }))).toBe("mac-safari");
    expect(detectPlatform(signals(desktop, { maxTouchPoints: 0 }))).toBe("desktop");
  });
});

describe("leaving the app", () => {
  const invite = "https://hub.example/invite/abc?openExternalBrowser=1";

  it("keeps the whole invite address", () => {
    expect(externalBrowserUrl(invite, "ios")).toBe(`x-safari-${invite}`);
    expect(externalBrowserUrl(invite, "android")).toContain(
      "intent://hub.example/invite/abc?openExternalBrowser=1#Intent;scheme=https;",
    );
    expect(externalBrowserUrl(invite, "desktop")).toBeNull();
  });

  it("adds the LINE parameter once", () => {
    expect(withLineParameter("https://hub.example/invite/abc")).toBe(invite);
    expect(withLineParameter(invite)).toBe(invite);
  });
});
