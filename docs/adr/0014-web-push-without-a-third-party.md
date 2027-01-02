# 0014. Web Push without a third party

- Status: Accepted
- Date: 2026-12-27

## Context

Officers discover a join request only by opening the Invites tab, and players learn from a chat that a plan is ready. The app is a web app on Vercel Hobby with a small Neon database, used mostly from phones.

Options considered:

- **A push provider** (OneSignal, Firebase Cloud Messaging): ready-made dashboards, but another account, a script in the page and the players' devices on somebody else's servers.
- **Telegram bot** (M7): reaches only who uses Telegram, and needs a bot in every group.
- **Web Push**: a standard of the browsers, free, and iOS supports it for apps on the Home Screen since 16.4.

## Decision

- Web Push with our own VAPID keys and the `web-push` library, sent from the server actions with `after()`. No queue. The one scheduled job, for the attack reminder, is a call to the app every hour (a GitHub Actions workflow at first, cron-job.org since [0017](0017-scheduled-jobs-from-cron-job-org.md)): Vercel Hobby allows one run per day.
- The database list is the source of truth and push is an extra: everything works without keys, without permission and on browsers that have no push.
- Messages use the declarative format, which a service worker of ours reads where the browser does not. The worker handles push only, with no offline cache.
- A device belongs to a session, so signing out stops it.
- Plans are sent by an officer, never automatically: only a person knows when a plan is worth reading.

## Consequences

- Delivery is best effort. A push that fails for a reason other than an unknown device is not tried again; the list has it.
- iPhone users must install the app first.
- Each environment needs its own pair of keys.
