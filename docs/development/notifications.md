# Notifications

Everything a person should know arrives in one list, `/notifications`, behind the bell of the header, on the dashboard too. Devices that turned push on also show it as a system notification ([ADR 0014](../adr/0014-web-push-without-a-third-party.md)). Code: `apps/web/src/features/notifications`.

## What is sent

| Kind              | When                                                                                         | Who receives it                                             | Tap opens                         |
| ----------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------- |
| `join-request`    | Somebody accepts a general invite link for the first time                                    | Officers of the alliance; hub admins if none has an account | Members → Invites                 |
| `accepted`        | Somebody else links the account to a player                                                  | The owner of the account                                    | War plan                          |
| `war-plan`        | An officer presses **Notify** on the war plan, finished or not                               | Players of the chosen battlegroups, sender included         | The war, their BG                 |
| `defense-plan`    | An officer presses **Notify** on the defense, finished or not                                | Players of the chosen battlegroups, sender included         | The defense                       |
| `attack-reminder` | Every 4, 6 or 8 hours while the attack of a war is on, or when an officer presses **Remind** | Players who did not say they joined                         | The war, with the question on top |

- Disabled players, players without a linked account and people who turned the kind off receive nothing. The dialog of the officer shows these numbers before sending.
- The same plan of a battlegroup can be sent again after 5 minutes. The check is one atomic write on `notification_sends`, so two officers cannot send it twice together.
- By default everything a person can receive is on. **Members get only the war kinds**: join requests, and their switch, exist only for officers and hub admins. A hub admin who plays in no alliance gets only join requests, and only of the alliances where no officer has a linked account: elsewhere the officers answer them, and the dashboard still counts who waits.
- A text can appear on a locked screen: it holds the alliance tag and numbers, never the name of a person. The title starts with the tag (`[ZA] Attack plan ready`), because a person can hear from more than one alliance.
- Linking the account, or removing it, marks its join request as read for every officer.

- An account that plays two or more players in an alliance gets one notification per player, with the in-game name at the end of the title (`[ZA] Attack plan ready · Joo2`). A tap switches to that player first, then opens the page (`/notifications/<id>`).

## The attack reminder

The attack starts an hour after matchmaking (23:00 in Rome), with nobody pressing anything, or when an officer opens a war by hand, see [War calendar](war-calendar.md): from then the war plan asks every player **Did you join the attack?**. **Yes, I am in** stops the reminders of that war for that player and can be undone; **Not yet** counts the hours again from there, and the card then says from what time we ask again. Two hours before the attack ends, whoever has not said **Yes** gets one last reminder, whatever their hours, unless they were asked or answered in the half hour before that mark; the run being hourly, it goes out between 2h15 and 1h15 before the end. Like the others, it is not sent at night. Code: `apps/web/src/features/attack-check`.

- It ends at the war's `attack_ends_at`, when the war gets a result, or when the next war opens.
- Each player chooses how often in Settings: 4 (default), 6 or 8 hours. Nobody is reminded from 23:00 to 08:00 of their own time: the browser tells the time zone, and Europe/Rome is used until it does. Times are written in 24 hours or with AM and PM by the first language of the browser (`lib/clock.ts`).
- Officers have the button **Joined 6/10** on the war plan of each battlegroup: who joined, who did not, who did not answer. They can change an answer and remind the missing ones at once. A reminder sent by an officer also arrives at night, and the same player cannot be reminded twice within 5 minutes.
- The list holds one row per war: each reminder takes the place of the previous one.

cron-job.org calls `POST /api/reminders/attack` every hour with a secret ([Scheduled jobs](../process/scheduled-jobs.md)), and the app decides who is due. The workflow `attack-reminder.yml` makes the same call and is only a manual fallback. It is free, but:

- It calls **only production**, and only while the repository variable `ATTACK_REMINDER_PRODUCTION` is `true`. The workflow has no schedule: GitHub started scheduled runs late or not at all, which is why cron-job.org does it. Everywhere else, run it by hand (see [Setup](#setup)).
- Each run wakes the database for one query, about 15 of the 100 compute hours a month of Neon Free.

## The list

**Unread** comes first, then **Read**. Opening a notification reads it; **Mark all read** does the rest. The number on the bell counts the unread ones.

A notification whose subject is over stays in the list, but it cannot be opened and is never unread:

| Kind              | Over when                                                                                   | Label   |
| ----------------- | ------------------------------------------------------------------------------------------- | ------- |
| `war-plan`        | The war has a result, a newer war closed it (and nobody reopened it), or its season is over | Ended   |
| `defense-plan`    | Its season is over                                                                          | Ended   |
| `attack-reminder` | The attack is over                                                                          | Ended   |
| `join-request`    | The account was linked or removed                                                           | Handled |

An `attack-reminder` is also **Handled** once the person it belongs to answered it, in that alliance, after it was sent (`isHandled` in `queries.ts`): "Yes", "Not yet" and a taken-back answer all count, because `attack_checks.answered_at` keeps the time of the last tap. It stays openable, so the answer can be changed, but it is read, not counted on the bell, and its text says "answered" instead of "tap to answer". The next reminder of the war replaces the row, so it starts active again, unless the person joined.

This is worked out when the list is read (`isExpired` in `queries.ts`), so nothing has to be updated when a war closes. A push that is still on a phone then opens the list instead of the old page.

Join requests are also visible without notifications: a number on **Members** (on **More** on a phone), which then opens the Invites tab, and a button on the alliance card of `/dashboard`.

Notifications can be deleted, for good and without confirmation: a swipe to the left on a phone, a trash button from the tablet up (`removeNotification`). Ages read "5 min ago", "3 h ago", then "1d 3:20 ago" like the war countdown, and a date after 30 days.

## What a person chooses

**Settings → Notifications**: push on this device (with a test), and one switch per kind for the account, and, for who can hear from two alliances or more (the hub admin: all of them), one switch per alliance (`notification_muted_alliances`). Off means neither push nor list; a muted alliance also shows no notice on its War and Defense pages. The browser's question appears only after a tap: on the switch **This device**, or on the button of the guide.

## Guiding people to turn it on

Browsers allow no notification without a tap, so the app asks for it (`push-guide.tsx`):

- **At the first visit to Settings** on a device where push is off, a panel opens with one button. On iPhone and iPad without the installed app it shows the steps to install it; where the permission was refused, the steps to allow it again.
- **On War and Defense** a notice opens the same panel, while push is off on the device or the attack or defense plan is switched off for the account (then **Turn on** only switches them back). The X hides it until the next visit: it insists on purpose until the war notifications are on.
- Neither shows where push is not set up or impossible.
- **Turn on notifications** also switches the three war kinds back on for the account, if they were off: it promises them. The switch **This device** changes the device only.
- That the panel of Settings was shown is remembered per device (`localStorage`), not per account, because the permission belongs to the device.

The **Guide** section holds the written steps. The offer to install the app does not open by itself on Settings, so the two panels never stack.

## Where push works

| Device                   | Works in                                                        |
| ------------------------ | --------------------------------------------------------------- |
| iPhone, iPad (iOS 16.4+) | Only the app installed on the Home Screen, opened from its icon |
| Android                  | Chrome, Edge, Firefox and Samsung Internet, installed or not    |
| Computer                 | Current browsers; most need to be running                       |

It needs HTTPS. `http://localhost` is the exception, so `pnpm dev` works in a browser on the same computer, but not on a phone that opens the computer's address: there the list still works, and Settings says that https is missing.

## How it works

1. An action writes the rows in `notifications` with one statement, and the pushes leave in `after()`, once the response is sent. A push service that is slow or down cannot fail the action.
2. `web-push` encrypts each message and signs it with the VAPID keys. The body is the [declarative format](https://www.w3.org/TR/push-api/): recent Safari shows it by itself, other browsers through `public/sw.js`. The service worker has no `fetch` handler, so it never caches pages.
3. A push service that answers 404 or 410 no longer knows the device: its row is deleted.
4. A tap opens `/notifications/<id>`, which checks the owner, marks the row as read and redirects straight to the page it is about. The service worker always uses the address of its own device, whatever address the sender had.

`push_subscriptions` belongs to a session with a cascade: signing out, or deleting the session, removes the device. Expired sessions are skipped. The device registers again by itself after a new sign-in with the same account or a change of keys. Only the addresses of known push services are accepted, because the server calls them.

There is no polling. The counts come with the page and are read again when the app returns to the front (at most once a minute) or when a push arrives. Rows older than 90 days are deleted when new ones are written.

## Setup

Push is off until both keys exist; the list works without them. A wrong key only turns push off, with a line in the log.

| Variable            | Meaning                                                      |
| ------------------- | ------------------------------------------------------------ |
| `VAPID_PUBLIC_KEY`  | Identifies the app to the push services; sent to the browser |
| `VAPID_PRIVATE_KEY` | Secret. Signs every push                                     |

Use a different pair for each environment, and keep it: with a new pair, every device has to open the app once before it receives again.

1. Print a new pair: `pnpm --filter @mcoc/web exec web-push generate-vapid-keys`
2. Local: put both in `.env` at the repository root and restart `pnpm dev`.
3. Vercel → Project → **Settings → Environment Variables**: add one pair for **Preview** limited to the branch `develop`, and another for **Production**. Mark the private key as **Sensitive**. Then redeploy.

`BETTER_AUTH_URL`, when it is https, is the contact address given to the push services.

### Attack reminder

`REMINDER_SECRET` (at least 32 characters) must have the same value in two places. Without it nobody is reminded automatically; the question and **Remind** still work.

1. Print one: `openssl rand -hex 32`
2. Vercel → Project → **Settings → Environment Variables**: add it for **Production**, marked as **Sensitive**, then redeploy.
3. GitHub → **Settings → Environments → production**: add it as a secret with the same name.
4. After the release that brings the reminder to production: GitHub → **Settings → Secrets and variables → Actions → Variables**, add `ATTACK_REMINDER_PRODUCTION` with the value `true`: it only lets the manual workflow call production. The hourly call is the cron-job.org job, whose header carries the same `REMINDER_SECRET`.

To try it locally, put any value in `.env`, restart `pnpm dev` and run this in Git Bash with that value:

```bash
curl -X POST -H "Authorization: Bearer <value>" http://localhost:3000/api/reminders/attack
```

## Adding a kind

1. Add it to `notificationKinds` in `packages/db/src/schema/notifications.ts`.
2. Add its texts to `kinds.ts` (if people can turn it off) and `messages.ts`, with a test, and its icon to the page of the list.
3. Call `notify()` with the recipients. Choose them on the server, inside one alliance.
