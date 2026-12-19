# Authentication

Sign-in uses [Better Auth](https://www.better-auth.com), hosted in `apps/web` (decision: [ADR 0012](../adr/0012-better-auth-with-social-login.md)). Methods: Discord, Google and Telegram. There is no email sign-in.

## How it works

- `apps/web/src/lib/auth.ts` builds the server instance. A provider is on only when its variables are set; `/login` shows one button per enabled provider.
- The Better Auth routes live at `/api/auth/*`.
- The **admin** of the alliance is the account in `alliances.owner_user_id`. Only the admin can open `/admin` and change members.
- The admin creates an **invite link** in `/admin` (Invite links) and sends it by hand, for example on Telegram. The link is `…/invite/<token>`, shown once, valid for 1, 7 or 30 days and revocable.
- Someone who opens the link signs in and presses **Join the alliance**. The account then appears under **Accounts** in `/admin`, where the admin links it to the player's member entry (or removes it).
- Local development with no provider configured keeps `/admin` open (not on Vercel).

## Environment variables

Names only, never values in chat, issues or logs. Set them in Vercel (Project → Settings → Environment Variables) per environment and in `.env` locally.

| Variable                                      | Needed for                                                                              |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                          | Signing sessions. At least 32 characters: `openssl rand -base64 32`                     |
| `BETTER_AUTH_URL`                             | Public address of the deployment, e.g. `https://<domain>` (callbacks and invite links)  |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`  | Discord sign-in                                                                         |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`    | Google sign-in                                                                          |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` | Telegram sign-in (username without `@`)                                                 |
| `ALLIANCE_CREATION_ENABLED`                   | `true` lets a signed-in user create or claim the alliance in production. Off by default |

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

1. In Telegram open [@BotFather](https://t.me/botfather) → `/newbot` → choose a name and a username ending in `bot`. BotFather replies with the **token**.
2. `/setdomain` → pick the bot → send the domain **without** `https://` (e.g. `example.vercel.app`). A bot serves one domain, so use one bot per deployment you want to sign in on.
3. Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_BOT_USERNAME` (without `@`).
4. Telegram needs a public HTTPS address: it cannot be tried on `localhost`.

## First start in production

1. Set the variables above on Vercel, plus `ALLIANCE_CREATION_ENABLED=true`, and redeploy.
2. Open `/login`, sign in, then open `/admin`. Create the alliance, or press **Claim the alliance** if one already exists without an admin.
3. Set `ALLIANCE_CREATION_ENABLED` back to `false` (or remove it) and redeploy, so nobody else can claim or create an alliance.

## Database

Migration `0008_auth_and_invites` adds `users`, `sessions`, `accounts`, `verifications`, `alliance_invites` and `alliance_accounts`, and turns `alliances.owner_user_id` and `alliance_members.user_id` into references to `users`. When Better Auth is upgraded, run `npx auth@<version> generate` against a temporary config to compare its expected schema with `packages/db/src/schema/auth.ts`.
