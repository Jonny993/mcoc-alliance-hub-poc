# Notifications

Everything a person should know arrives in one list, `/notifications`, behind the bell of the header, on the dashboard too. Devices that turned push on also show it as a system notification ([ADR 0014](../adr/0014-web-push-without-a-third-party.md)). Code: `apps/web/src/features/notifications`.

## What is sent

| Kind           | When                                                           | Who receives it                                     | Tap opens         |
| -------------- | -------------------------------------------------------------- | --------------------------------------------------- | ----------------- |
| `join-request` | Somebody accepts a general invite link for the first time      | Officers of the alliance and hub admins             | Members → Invites |
| `accepted`     | Somebody else links the account to a player                    | The owner of the account                            | War plan          |
| `war-plan`     | An officer presses **Notify** on the war plan, finished or not | Players of the chosen battlegroups, sender included | The war, their BG |
| `defense-plan` | An officer presses **Notify** on the defense, finished or not  | Players of the chosen battlegroups, sender included | The defense       |

- Disabled players, players without a linked account and people who turned the kind off receive nothing. The dialog of the officer shows these numbers before sending.
- The same plan of a battlegroup can be sent again after 5 minutes. The check is one atomic write on `notification_sends`, so two officers cannot send it twice together.
- By default everything a person can receive is on. **Members get only the war kinds**: join requests, and their switch, exist only for officers and hub admins. A hub admin who plays in no alliance gets only join requests.
- A text can appear on a locked screen: it holds the alliance tag and numbers, never the name of a person.
- Linking the account, or removing it, marks its join request as read for every officer.

## The list

**Unread** comes first, then **Read**. Opening a notification reads it; **Mark all read** does the rest. The number on the bell counts the unread ones.

A notification whose subject is over stays in the list, but it cannot be opened and is never unread:

| Kind           | Over when                                                                                   | Label   |
| -------------- | ------------------------------------------------------------------------------------------- | ------- |
| `war-plan`     | The war has a result, a newer war closed it (and nobody reopened it), or its season is over | Ended   |
| `defense-plan` | Its season is over                                                                          | Ended   |
| `join-request` | The account was linked or removed                                                           | Handled |

This is worked out when the list is read (`isExpired` in `queries.ts`), so nothing has to be updated when a war closes. A push that is still on a phone then opens the list instead of the old page.

Join requests are also visible without notifications: a number on **Members** (on **More** on a phone), which then opens the Invites tab, and a button on the alliance card of `/dashboard`.

## What a person chooses

**Settings → Notifications**: push on this device (with a test), and one switch per kind for the account. Off means neither push nor list. The browser's question appears only after a tap on the switch **This device**.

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

## Adding a kind

1. Add it to `notificationKinds` in `packages/db/src/schema/notifications.ts`.
2. Add its texts to `kinds.ts` (if people can turn it off) and `messages.ts`, with a test, and its icon to the page of the list.
3. Call `notify()` with the recipients. Choose them on the server, inside one alliance.
