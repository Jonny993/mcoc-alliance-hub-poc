# 0016. Fight videos on YouTube, without a Telegram bot

- Status: Accepted
- Date: 2026-12-28

## Context

The roadmap (M7) planned a Telegram bot: members send fight videos to it, it stores Telegram `file_id`s and the app opens the bot chat to replay a video. The players of the alliances are mostly abroad and use LINE; they avoid Telegram. A bot would also need its own process and token, and a bot in every group ([ADR 0014](0014-web-push-without-a-third-party.md) reached the same conclusion for notifications).

## Decision

- There is no Telegram bot and no `apps/bot`. Players are not tied to a Telegram account inside the app: the members have only an in-game name. Signing in with Telegram stays, as one provider among others ([ADR 0012](0012-better-auth-with-social-login.md)).
- Fight videos are uploaded to YouTube by the members. The app keeps only the link, with the node and the fight it belongs to, and shows the video in the app.
- Whether that is a small player of our own or a free embed library is left open and will be decided when the feature is planned.

## Consequences

- No bot to host, no secret to keep, and nothing depends on Telegram.
- Videos live on YouTube, so a removed or private video leaves a dead link to handle.
- ADRs 0002 and 0014 still mention the bot as it was planned; they are kept as written. This one replaces that plan.
- The `alliance_members.telegram_name` column is no longer written or shown. It stays in the database with its values.
