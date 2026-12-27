# 0012. Self-hosted Better Auth with social sign-in

- Status: Accepted
- Date: 2026-12-18

## Context

M4 needs accounts: people join an alliance with an invite link and sign in. The proposal in the roadmap was Neon Auth. The players are about 30 people who already use Discord and Telegram, and there is no domain of our own, so we cannot send email.

Options considered:

- **Neon Auth** (managed Better Auth inside Neon): no code to host, but it ties accounts to Neon and keeps users and sessions outside our migrations.
- **Better Auth, self-hosted**: free, no user limit, runs in our Next.js app and stores users and sessions in our own Neon database through the Drizzle adapter, so the tables live in our migrations like the rest of the schema.
- **Auth.js / hand-written**: more work for the same result.

Email needs a sending service and a verified domain (SPF/DKIM). A `*.vercel.app` address cannot be verified, so email verification, password reset and magic links are not available for now.

## Decision

- Use **Better Auth** (`better-auth`, v1.7) inside `apps/web`, with the Drizzle adapter on the existing Neon HTTP client. Tables `users`, `sessions`, `accounts`, `verifications` are in `packages/db`.
- **Social sign-in only**: Google, Discord, Telegram and LINE (built into Better Auth; no email scope, a placeholder address instead). No email and password, no magic link, no email sending. A provider is enabled only when its credentials are set in the environment.
- **Telegram** uses the community plugin [`better-auth-telegram`](https://github.com/vcode-sh/better-auth-telegram) (MIT, supports Better Auth 1.7) with **Log In With Telegram** (OpenID Connect): Better Auth has no built-in Telegram provider. The first version used the Login Widget, replaced because it is an iframe that cannot look like the other buttons. It needs a bot switched to OpenID Connect and a public HTTPS address, so it cannot be tried on `localhost`. Telegram does not share an email: the plugin stores a placeholder that cannot receive mail.
- **Roles**: the **hub admin** owns the hub, not one alliance: accounts whose verified email is listed in `HUB_ADMIN_EMAILS`. They create, rename and delete (archive) alliances and manage all of them. **Officers** and **members** are the linked rows of `alliance_members`: officers manage their alliance (seasons, defense, war, rosters, players, invites), but cannot demote, remove or unlink themselves or an officer appointed by someone else; members edit only their own roster.
- **Invite only**: an account that is not in an alliance sees a courtesy page and no data. One account may be in several alliances and picks one on `/dashboard`. The sections of an alliance live under its slug (`/<slug>/war`), so a link says which alliance it is about.
- **Invites**: an officer or the hub admin creates a link in Members & invites. Only a SHA-256 hash of the token is stored, so the link is shown once. A link expires (1, 7 or 30 days) or is revoked, and can be used by many people. Accepting it records the account in `alliance_accounts`. Joining gives read access; an officer or the hub admin then links the account to the player's member row by hand (account merge, [#50](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/50)).
- **Local development**: with no sign-in configured and outside Vercel, the app is open as the hub admin so it and the seed scripts work out of the box. A production build needs `LOCAL_OPEN_ACCESS=true` for that. This never applies on Vercel.

## Consequences

- One more secret to keep on Vercel (`BETTER_AUTH_SECRET`) and an OAuth app per provider.
- Users and sessions are in our database; sign-out and session cleanup are ours to maintain, and a Better Auth upgrade may need a new migration (`npx auth generate` shows the expected schema).
- The Telegram plugin is a community package: pin its version and review upgrades.
- Without email there is no account recovery: a person who loses access to their Discord, Google or Telegram account asks the admin for a new invite and a re-link.
- Adding email later (when there is a domain) means a sending service plus enabling the Better Auth email features; nothing here blocks it.
