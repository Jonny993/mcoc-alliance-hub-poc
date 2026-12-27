import { z } from "zod";

/**
 * The push services of the browsers. The server calls the address a browser hands over, so only
 * these are accepted: anything else could make it call an address of somebody's choice.
 */
const pushHosts = [
  "fcm.googleapis.com", // Chrome, Edge on Android, Samsung Internet
  ".push.apple.com",
  ".push.services.mozilla.com",
  ".notify.windows.com", // Edge on Windows
];

export function isPushEndpoint(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname, port, username, password } = new URL(value);
  if (protocol !== "https:" || port !== "" || username || password) return false;
  return pushHosts.some((host) =>
    host.startsWith(".") ? hostname.endsWith(host) : hostname === host,
  );
}

const base64url = /^[\w-]+=*$/;

/** What `PushSubscription.toJSON()` gives. */
export const subscriptionSchema = z.object({
  endpoint: z.string().max(2000).refine(isPushEndpoint),
  keys: z.object({
    p256dh: z.string().max(200).regex(base64url),
    auth: z.string().max(100).regex(base64url),
  }),
});

export type SubscriptionInput = z.infer<typeof subscriptionSchema>;
