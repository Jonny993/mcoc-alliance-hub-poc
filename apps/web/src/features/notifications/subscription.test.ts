import { describe, expect, it } from "vitest";

import { isPushEndpoint, subscriptionSchema } from "./subscription";

describe("isPushEndpoint", () => {
  it.each([
    "https://fcm.googleapis.com/fcm/send/abc",
    "https://web.push.apple.com/abc",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://wns2-par02p.notify.windows.com/w/?token=abc",
  ])("accepts the push service %s", (endpoint) => {
    expect(isPushEndpoint(endpoint)).toBe(true);
  });

  it.each([
    "http://fcm.googleapis.com/fcm/send/abc",
    "https://localhost/abc",
    "https://169.254.169.254/latest",
    "https://fcm.googleapis.com.example.com/abc",
    "https://evilpush.apple.com/abc",
    "https://fcm.googleapis.com:8443/abc",
    "https://user@fcm.googleapis.com/abc",
    "not an address",
  ])("refuses %s", (endpoint) => {
    expect(isPushEndpoint(endpoint)).toBe(false);
  });

  it("refuses a subscription without its keys", () => {
    const endpoint = "https://web.push.apple.com/abc";
    expect(subscriptionSchema.safeParse({ endpoint, keys: {} }).success).toBe(false);
    expect(
      subscriptionSchema.safeParse({ endpoint, keys: { p256dh: "BN_-", auth: "a1" } }).success,
    ).toBe(true);
  });
});
