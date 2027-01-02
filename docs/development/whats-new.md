# What's new

A sheet that opens once per person, on the first start after a release, and can be opened again from Settings (next to the build line).

- **Texts** live in `apps/web/src/features/whats-new/releases.ts`, newest first, in plain words for players. The GitHub release notes are for developers and are not used.
- **Every release adds one entry**, in the pull request that prepares it, even when it only has small fixes. An entry has an `id` that is a UTC moment, `YYYY-MM-DDTHH:mm` (several releases can go out on the same day; never use a future day), an older entry may have a bare day, an intro and 2–4 items (icon, short title, one sentence). Items with `officers: true` are shown only to officers and the hub admin.
- **Seen** is a flag per person (`whats-new:<id>`, table `user_flags`), saved when the sheet is shown, so it does not come back after a reload and follows the person across devices.
- **It waits** for a tour, a dialog or the install sheet on screen, and is not shown to someone who has not seen the welcome tour yet.
- A release with no new entry opens nothing.
