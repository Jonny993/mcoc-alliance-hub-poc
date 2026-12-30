# Authentication

Sign-in uses [Better Auth](https://www.better-auth.com), hosted in `apps/web` (decision: [ADR 0012](../adr/0012-better-auth-with-social-login.md)). Methods: Google, Discord, Telegram and LINE. There is no email sign-in.

## How it works

- `apps/web/src/lib/auth.ts` builds the server instance. A provider is on only when its variables are set; `/login` shows one button per enabled provider.
- The Better Auth routes live at `/api/auth/*`.
- **Invite only.** Every page of the app needs a signed-in account that belongs to an alliance. Anyone else is sent to `/login`, or, once signed in, to `/welcome`, which only asks them to check their invite. No data is shown.
- The home is `/dashboard`: the alliances the account can enter. The hub admin always sees it; an officer or member with a single alliance goes straight into it.
- The sections of an alliance have its tag in the address (`/xmnd/war` for the tag `XMN·D`: lower case, symbols dropped). `apps/web/src/proxy.ts` passes that part to the server, and access is checked on every request.
- Opening `/` (also the installed app, and after signing in) reopens the last alliance page seen on the device.

## Roles

| Role      | Who                                                      | Can do                                                                                                                              |
| --------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Hub admin | An account whose verified email is in `HUB_ADMIN_EMAILS` | Everything, in every alliance; creates, renames and deletes alliances (**Alliance settings**, `/admin`), re-enables removed players |
| Officer   | A linked account whose member entry has role `officer`   | War seasons, defense, war plan, rosters, players, invites and accounts of theirs                                                    |
| Member    | A linked account whose member entry has role `member`    | Their own roster; war, defense and other rosters read-only, no Admin group                                                          |

An officer cannot demote, remove or unlink themselves, nor an officer somebody else appointed (`alliance_members.officer_appointed_by`). Officers appointed before this was recorded can only be demoted by the hub admin.

Telegram gives no email and LINE is not asked for one, so the hub admin must sign in with Google or Discord.

## Removed players

Removing a member never deletes anything: it sets `alliance_members.disabled_at` (and `disabled_by`). The row keeps the roster, the battlegroup, the names and the account link, but the player is no longer part of the alliance.

Deleting a roster is separate from removing a member: officers and the hub admin (never the member themselves) can delete a member's whole roster from the roster page, after a confirmation that lists what goes. It removes the roster entries, the member's defenders on the open season defense and, in open wars (the latest war of the open season, or a reopened one), their planned fights (the attacker and the recorded deaths are cleared from the nodes, so the counters go; the enemy defender, strategy and video stay) and the champions they bring. The member, their account link, closed wars and closed seasons stay. It is one SQL statement (`features/roster/delete-roster.ts`).

- They take no seat, and signing in shows the page of an account outside any alliance.
- They leave the defense of the open season. Closed seasons are unchanged.
- Fights already planned in a war stay, marked **Removed**, until an officer removes them. Nothing new can be given to them.
- Their player links are revoked, and any invite of the same alliance is refused (checked on the server). Their name stays taken.
- **Members & invites → Disabled** (hub admin only) lists them and re-enables them, as a member, with no new invite. When the chosen battlegroup is full, one of its members is disabled in their place.
- **Copying players to another alliance** (hub admin only, checked on the server): **Copy to another alliance** in a player's actions and **Copy players** in the toolbar of Members open the same dialog (`copy-dialog.tsx`; rules in `copy-plan.ts`, statement in `copy.ts`). Name, role, the chosen battlegroup, the whole roster and the account link are copied; war, defense, seasons, notifications and invites stay in the source, and so does the player (it is a copy, so the source can be archived afterwards). An officer's `officer_appointed_by` is the hub admin in the copy. A player whose account is a **removed** player of the destination is re-enabled there instead of duplicated, and their old roster there is replaced. Left out, with the reason shown: an account already active there, a name already taken there, no room in the battlegroup or the alliance. The whole copy is one statement that checks these rules again, so it happens whole or not at all.
- There is no permanent deletion. **Deleting an alliance** (hub admin) archives it: `alliances.archived_at` is set, its active members are disabled with that same instant and its invite links are revoked, in one statement. It disappears from the dashboard, its address, invites, the welcome page and notifications; seasons, wars, defense and rosters are kept, and its name and tag stay taken. **My alliances** lists the deleted ones for the hub admin, and **Restore** brings back the alliance with the members it had when it was deleted (players removed earlier stay removed). Anything that works across all alliances must skip the archived ones.
- There is no permanent deletion of players either: the profile of a removed player cannot be deleted from the welcome page.

Officers can remove members as before and do not see the Disabled tab. "Disabled" is wording for the hub admin only: officers and members read "Removed".

## Several methods, one profile

A second method made with the same verified email (Google and Discord) opens the same profile. Telegram and LINE share no email, so signing in with them first creates another profile. To avoid that:

- **Settings → Sign-in methods** connects and disconnects methods while signed in (never the last one). Disconnecting asks a recent sign-in.
- A profile that is already a double and belongs to no alliance (and is not a removed player) can be deleted from the welcome page ("Delete this profile"), then its method connected to the real one.
- The profile keeps the email it was created with: the hub admin must have signed up with Google or Discord.

## Several players for one account

A person may play more than one game account, even in the same alliance and battlegroup (Kabam allows it, as long as nobody else plays them). One sign-in is then linked to several players (`alliance_members.user_id`, no longer unique per alliance), at most `MAX_PLAYERS_PER_ACCOUNT` (3) per alliance.

- **Who links.** Only officers and the hub admin, from a player's menu in Members: **Alt account of…** picks an account that already plays in the alliance (`linkAltAccount`). Members cannot ask for it. An officer cannot add a player to their own account; another officer or the hub admin does. Linking an officer row keeps the rule of any other link (whoever appointed it, or the hub admin). **Unlink account** takes one player back to "no account"; **Remove account** in Invites unlinks all of them. Demoting, removing and unlinking follow `mayDemote`, unchanged.
- **Who is playing.** The player in use is remembered per alliance in the cookie `mcoc_player_<alliance id>` (`pickMembership`: the remembered one, else an officer, else the first). Roles, roster, war and defense are those of that player. The hub admin flag belongs to the sign-in. **Settings** shows **Playing as** when the account has two or more players in the alliance; on tablet and desktop the signed-in card at the bottom of the sidebar opens it upward (`AccountMenu`).
- **Test as player.** A hub admin who also plays can switch on **Test as player** in Settings (on desktop, in the sidebar menu): `getViewer` then drops the admin rights and the app works with those of the active player only (cookie `mcoc_test_as_player`, 30 days, only read for a real hub admin, and it can only take rights away). **Back to Admin** in the same place turns it off.
- **Members.** Players of one person that share a battlegroup are grouped under a colored bar (`ColorGroup`); in another battlegroup each row has the same color bar and a chip with the other player. Rows keep one height.
- **Who the person is called.** Where the app names an account instead of the player in use (the people on the Activities page, who sent a plan, who removed a player), it uses the in-game name of the player the account has had longest: `alliance_members.linked_at`, kept by a trigger whenever `user_id` changes (for links made before it existed it starts from `updated_at`; unlinking a player and linking it again with Alt account of… puts it last), never the name of the sign-in provider. What a player does is shown under that player's own name (`activity_log.member_id`). Bringing a removed player back checks the limit of 3 again.
- **Notifications and the log** carry the player (`notifications.member_id`, `activity_log.member_id`). With two or more players in the alliance the title ends with the in-game name, and a tap on a push opens the page as that player.

## Invites

- An officer or the hub admin creates an **invite link** in **Members & invites** (Invites tab) and sends it by hand, for example on Telegram. The link is `…/invite/<token>`, shown once, valid for 1, 7 or 30 days and revocable.
- Someone who opens the link signs in and presses **Join the alliance**. The account then appears under **Waiting to be linked** in the Invites tab, where it is linked to the player's member entry (or removed). Officers and hub admins are [notified](notifications.md) of it.
- **Player link**: the invite button on a player's row (Players tab) makes a link for that player only. Whoever accepts it is linked to the member at once. It works once, and a new one replaces the previous.
- For a general link, **Waiting to be linked** links the joined account to a member, or **New player** creates the member already linked.
- **This is me**: the hub admin enters without a player entry. While their account is linked to no player of the alliance, every free row shows this button, which links them without an invite.
- Local development with no provider configured opens the whole app as the hub admin (never on Vercel). A local production build (`pnpm start`, e2e) also needs `LOCAL_OPEN_ACCESS=true`.
- **From a phone on the same network** (`http://<pc-ip>:3000`, `pnpm dev` only): sign-in and invite links follow the address used, when `BETTER_AUTH_URL` is unset or on `localhost`. Add `http://<pc-ip>:3000/api/auth/callback/discord` to the redirects of the Discord app. Google does not accept IP addresses and Telegram needs HTTPS, so neither works this way.

## In-app browsers and installing

Invite links are often opened inside the browser of a chat app, which does not keep the sign-in.

- Invite links carry `openExternalBrowser=1`, which makes LINE open them in the phone's browser.
- LINE opens its own app to sign in and returns to the phone's normal browser. From a private tab that return fails (the state cookie lives in the private tab). The sign-in page then shows a notice, in the normal tab (`/login?provider=line&error=...`, set through `errorCallbackURL`) and in the original tab on return when there is still no session: copy the link to a normal tab, or sign in with LINE inside the browser (`disable_auto_login=true`, sent for that one sign-in). No security check is relaxed.
- `/login` and `/invite/<token>` detect other in-app browsers (`features/install/browser.ts`) and offer **Open in browser** (tried at once on Android) and **Copy link**. Not every app can be detected, so phones always see a small **Copy link**.
- The first time someone is inside an alliance the app offers to install itself: the browser's own prompt in Chrome and Edge, illustrated steps elsewhere. **Remind me later** and the close button do the same. In a browser the header always keeps an install icon (the installed app does not show it), and **Settings** has the entry. The "already asked" mark lives in the device's local storage.

## Environment variables

Names only, never values in chat, issues or logs. Set them in Vercel (Project → Settings → Environment Variables) per environment and in `.env` locally.

| Variable                                       | Needed for                                                                             |
| ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                           | Signing sessions. At least 32 characters: `openssl rand -base64 32`                    |
| `BETTER_AUTH_URL`                              | Public address of the deployment, e.g. `https://<domain>` (callbacks and invite links) |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`   | Discord sign-in                                                                        |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`     | Google sign-in                                                                         |
| `LINE_CLIENT_ID`, `LINE_CLIENT_SECRET`         | LINE sign-in (Channel ID and Channel secret)                                           |
| `TELEGRAM_CLIENT_ID`, `TELEGRAM_CLIENT_SECRET` | Telegram sign-in (Log In With Telegram, OpenID Connect)                                |
| `HUB_ADMIN_EMAILS`                             | Comma separated emails of the hub admins                                               |

Sign-in is on when `BETTER_AUTH_SECRET` and at least one provider are set.

## Create the sign-in apps

Replace `<domain>` with the deployment's address, for example the production domain on Vercel.

### Discord

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) → **New Application**.
2. **OAuth2** → copy the **Client ID**; **Reset Secret** → copy the **Client Secret**.
3. **OAuth2 → Redirects** → add `https://<domain>/api/auth/callback/discord` (and `http://localhost:3000/api/auth/callback/discord` for local work). Save.
4. Set `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET`.

### Google

1. Open the [Google Cloud Console](https://console.cloud.google.com/) → create a project → **APIs & Services → OAuth consent screen** (External, app name, your email; add the players as test users while it stays in "Testing", or publish it).
2. **Credentials → Create credentials → OAuth client ID** → type **Web application**.
3. **Authorized redirect URIs** → `https://<domain>/api/auth/callback/google` (and `http://localhost:3000/api/auth/callback/google`).
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

### Telegram

Telegram sign-in is **Log In With Telegram** (OpenID Connect), a redirect like the other providers.

1. In Telegram open [@BotFather](https://t.me/botfather) → `/newbot` → name the bot after the app.
2. Open BotFather's Mini App → the bot → **Login Widget** → **Switch to OpenID Connect Login**. This permanently turns off the old widget for that bot.
3. **Redirect URIs** → `https://<domain>/api/auth/callback/telegram-oidc`.
4. Copy the **Client ID** and **Client Secret** into `TELEGRAM_CLIENT_ID` and `TELEGRAM_CLIENT_SECRET`. The secret is not the bot token.
5. Telegram needs a public HTTPS address: it cannot be tried on `localhost`.

### LINE

1. Open the [LINE Developers Console](https://developers.line.biz/console/) and sign in with a LINE account → create a **provider** → **Create a LINE Login channel** (app type **Web app**).
2. **LINE Login** tab → **Callback URL**: `https://<domain>/api/auth/callback/line` and `http://localhost:3000/api/auth/callback/line`, one per line.
3. **Basic settings** → set `LINE_CLIENT_ID` to the Channel ID and `LINE_CLIENT_SECRET` to the Channel secret.
4. A new channel is **Developing**: only its admins and testers can sign in. Switch it to **Published** for everyone (it cannot be switched back).

The email permission is not needed: the account gets a placeholder address.

## First start in production

1. Set `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=https://mcoc-alliance-hub-poc.vercel.app`, at least one provider and `HUB_ADMIN_EMAILS` on Vercel, then redeploy.
2. Open `/login` and sign in with Google or Discord using one of the admin emails.
3. On `/dashboard` add the alliance (or enter an existing one), add its players in `/members` and invite them from their row.

Until step 1 is done nothing is accessible on Vercel: `/login` says sign-in is not set up.

## Database

Migration `0014_auth_and_invites` adds `users`, `sessions`, `accounts`, `verifications`, `alliance_invites` and `alliance_accounts`, the alliance `tag`, the war `opponent_tag`, and makes `alliance_members.user_id` a reference to `users`. `alliances.owner_user_id` is not used. Migration `0016_player_invites` adds `alliance_invites.member_id`. Migration `0017_officer_appointed_by` adds `alliance_members.officer_appointed_by`. Migration `0015_alliance_slug` adds `alliances.slug` (unique) and gives existing alliances without a tag one made from the initials of their name. Migration `0019_disabled_members` adds `alliance_members.disabled_at` and `disabled_by`. When Better Auth is upgraded, run `npx auth@<version> generate` against a temporary config to compare its expected schema with `packages/db/src/schema/auth.ts`.
