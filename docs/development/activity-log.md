# Activity log (menu: Activities)

For the hub admin only (issue 283): who does what, when and where, and who is online.

- **Page:** `/activity`, in the Admin group of the menu. Officers and members are sent to the dashboard; nobody is told that the log exists.
- **Visits:** `VisitTracker` (in the app layout) calls the `logVisit` server action when the page changes. It never runs on a timer, so an idle open tab costs nothing and the Neon database can still suspend. Opening the same section again within 30 minutes moves `last_at` of the same row.
- **Changes:** server actions call `recordChange(section, summary)` after a change worked (members in full, including accepted invites and what an edit changed: rename, group move, promotion; alliances; game settings; roster removals; war and defense only when they open, close, delete or set a result or season, never single nodes or defenders: the visit to the section already says who looked). One line naming the item.
- **Presence:** `users.last_seen_at` is written at most every 5 minutes per person, on a request they make anyway. "Online" means seen in the last 5 minutes.
- **Retention:** 90 days. About one new visit in a hundred deletes the older rows (`pruneActivity`), so there is no scheduled job.
- **Cost:** a few KB a day for 30 people; writes do not count as Neon egress. The page reads 50 rows and the people list once per load, with no auto-refresh.
- **Adding a logged action:** call `recordChange` next to the `revalidatePath` of the success path. It never throws.
- **Device:** the kind of device (phone, tablet, computer) is read from the User-Agent and kept with the presence and with each entry (`users.last_device`, `activity_log.device`). An iPad that asks for the desktop site reads as a computer.
- **Opening filter:** the log opens on the alliance of the header, or the first one when none is open yet; "All alliances" shows everything.
