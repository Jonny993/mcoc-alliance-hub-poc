/*
 * Service worker of the push notifications, and of nothing else: it has no `fetch` handler, so it
 * never stands between the app and the network. It is registered when somebody turns push on.
 */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

/** The declarative format, as `pushPayload` writes it. */
function read(event) {
  try {
    return event.data.json().notification ?? {};
  } catch {
    return {};
  }
}

self.addEventListener("push", (event) => {
  // Something must always be shown: a silent push makes Safari take the permission back.
  const { title = "MCOC Hub", body = "", navigate = "/notifications", tag, data } = read(event);
  const unread = data?.unread;
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, {
        body,
        ...(tag ? { tag, renotify: true } : {}),
        icon: "/icons/icon-192.png",
        data: { url: navigate },
      }),
      unread ? self.navigator.setAppBadge?.(unread).catch(() => {}) : undefined,
      // The pages that are open update their counts.
      self.clients
        .matchAll({ type: "window" })
        .then((pages) => pages.forEach((page) => page.postMessage("notifications-changed"))),
    ]),
  );
});

/** Shows the page of a notification in the window already open, or in a new one. */
async function open(address) {
  // Always on the address this device uses: the sender's can be another one, as with the
  // development server opened from a phone and from the computer.
  const { pathname, search, hash } = new URL(address, self.location.origin);
  const url = new URL(pathname + search + hash, self.location.origin);
  const pages = await self.clients.matchAll({ type: "window" });
  const page = pages.find((entry) => entry.visibilityState === "visible") ?? pages[0];
  if (page) {
    try {
      await page.focus();
      if (await page.navigate(url.href)) return;
    } catch {
      // The window cannot be moved from here: open another one.
    }
  }
  await self.clients.openWindow(url.href);
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(open(event.notification.data?.url ?? "/notifications"));
});
