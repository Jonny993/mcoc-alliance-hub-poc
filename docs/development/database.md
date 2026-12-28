# Database

PostgreSQL 18 on Neon, accessed through Drizzle ORM from [`@mcoc/db`](../../packages/db/README.md). Decision: [ADR 0004](../adr/0004-postgresql-on-neon-with-drizzle.md).

## Projects and branches

Production has its own Neon project, `mcoc-alliance-hub-poc-prod` (`broad-glade-50526994`), so that development and tests cannot use up its Free plan limits, which count per project. Everything else lives in `mcoc-alliance-hub-poc` (`blue-queen-34785208`). Never point tests or local work at the production project.

| Neon branch     | ID                           | Used by                                          |
| --------------- | ---------------------------- | ------------------------------------------------ |
| `production`    | `br-weathered-star-bhxleqq4` | `main` / production                              |
| `backup/*`      | rotated by CI                | [Copies of production](../process/backup.md)     |
| `develop`       | `br-green-boat-bg4w0cgx`     | `develop` / test environment                     |
| `tmp/*`         | short-lived                  | Agents, to verify migrations; deleted afterwards |
| personal branch | your own                     | Local development                                |

Never change the `production` branch by hand: every change goes through a migration.

## Local setup

1. Create a personal branch from `develop` in the Neon console.
2. Copy `.env.example` to `.env` at the repository root and set `DATABASE_URL` to that branch's connection string.
3. Apply migrations: `pnpm --filter @mcoc/db db:migrate`.

## Changing the schema

1. Edit or add tables in `packages/db/src/schema/` (one file per domain, re-exported from `schema/index.ts`).
2. Generate a migration: `pnpm --filter @mcoc/db db:generate --name <short-description>`.
3. Review the generated SQL in `packages/db/migrations/` and commit it with the schema change.
4. Apply it to your personal branch and test.
5. After merge, the CI applies migrations to `develop`; after the release merge, to `production` (see [Release process](../process/release.md)).

Generated migrations are never edited after they have been merged; fix mistakes with a new migration.

## Applying migrations

`pnpm --filter @mcoc/db db:migrate` runs `packages/db/scripts/migrate.ts`, which applies pending migrations over the same Neon HTTP driver as the app (Node.js runs the TypeScript file directly). It reads `DATABASE_URL` from the environment or the root `.env` and prints the target host before applying anything, so you can check you are not pointing at `production`.

In CI the `migrate` job of `.github/workflows/ci.yml` runs the same command with the `DATABASE_URL` secret of the GitHub environment that matches the branch (`develop` or `production`).

## Naming conventions

- English names only.
- TypeScript uses `camelCase`; the database uses `snake_case`. Drizzle's `casing: "snake_case"` maps them automatically, so columns are declared without explicit names (`updatedAt: timestamp()` becomes `updated_at`).
- Tables in singular-or-plural consistently per domain; prefer plural for collections (`champions`, `roster_entries`).
- Every table has a primary key; timestamps use `timestamp with time zone`.
- Migration history is stored in `drizzle.__drizzle_migrations`.

## Driver

The Neon serverless **HTTP** driver is used everywhere (Vercel, CI, local). It needs no TCP connection pool and works from environments that only allow HTTPS. Interactive transactions are not supported over HTTP; use `db.batch()` for atomic multi-statement writes, or revisit this choice in an ADR if real transactions become necessary.

## Health check

`checkDatabase(db)` runs `select 1` and returns `{ ok, latencyMs }` or `{ ok: false, error }` without throwing. The web app exposes it through `/api/health` (#5).

## Alliance and members

`alliances` and `alliance_members` (`packages/db/src/schema/alliance.ts`). A member has an in-game name (required, unique per alliance, case-insensitive), no Telegram name in the app (the `telegram_name` column and its values stay in the database, unused; an older CSV with that column still imports), exactly one battlegroup (1 to 3), a role (`officer` or `member`) and a nullable `user_id` that officers or the hub admin set to link the member to a signed-in account. An alliance has a `tag` (required, symbols allowed, e.g. `XMN·D`) and a unique `slug` derived from it, used in the addresses. The hub admin is not a member role (see [Authentication](authentication.md)) and takes no seat among the 30; an admin who also plays has a normal member row as well. A war stores the opposing alliance as two optional texts, `opponent_tag` and `opponent`; there is no table of opposing alliances. The limits (30 members, 10 per battlegroup) are enforced by the conditional `insert`/`update` statements in `apps/web/src/features/alliance/actions.ts`, because the HTTP driver has no interactive transactions. Officers and the hub admin manage players (and use the CSV/JSON exports); only the hub admin can use `/admin`. Accounts, invites and joined accounts are described in [Authentication](authentication.md).

### Mock data

`pnpm --filter @mcoc/db db:mock:seed` creates "Mock Alliance (dev)" with 30 members (3 battlegroups of 10, with one officer per group). It refuses to run if an alliance already exists. `pnpm --filter @mcoc/db db:mock:clear` deletes only that mock alliance (members cascade). **Safe way to add fake people:** `pnpm db:mock:add` adds the fictitious members to the alliance you already have (30 real in-game names, names only, no Telegram, placed in their battlegroup, max 10 per battlegroup, role member), each with every champion that exists at 7★, rank 5, signature 200 and ascension A2 for the champions that can ascend (the wiki `ascendable` flag, saved in `champions.ascendable` by the champion import; unknown counts as no). Run `pnpm db:refresh` first so the migration and the import have filled it. It never deletes anything and skips names that already exist; if a battlegroup is full it lists who did not fit. `pnpm db:mock:add -- --replace-old` first deletes the older made-up members (Aegis, Blaze, ...) with their rosters and defender placements, after listing them and asking you to type `replace`. `pnpm db:mock:refill` replaces only the rosters of the fictitious members with the full 7★ set (it shows what it changes and asks for confirmation; real members, seasons, globals and defense are untouched). `pnpm db:mock:reset` is **destructive**: it deletes every alliance with its members, rosters, seasons, globals and defense, then seeds the mock. It prints what it will wipe, saves a backup to `.data/backups/` and asks you to type `wipe` (or pass `--yes`). Use it only on a local or personal branch. **Snapshot of real data:** `pnpm db:mock:snapshot` exports the first alliance, its members, rosters, seasons, globals and defense to `.data/mock-snapshot.json` (git-ignored, real player data is never committed). When that file exists, `db:mock:seed` and `db:mock:reset` rebuild the mock alliance from it instead of random data; pass `-- --random` to the script to force the old random mock. Roster rows are matched to champions by slug, so a snapshot survives a champion re-import. Scripts, not migrations, so they never run on `production`; set `MOCK_PROTECTED_HOSTS` (comma separated hosts) to block a database on purpose.

The admin can rename and delete the alliance; deleting only archives it (see [Sign-in and access](authentication.md)). Tables that belong to an alliance, such as the future war plans, must reference `alliances.id` with `on delete cascade` so they are removed with it. Moving a member into a full battlegroup is refused unless the admin picks a member of that group to swap with; the swap is one statement.

### Import, export and admin rules

- Members & invites (`/members`) imports members from a CSV (`in_game_name`, `battlegroup`, `role`; an older file with a `telegram_name` column still imports and the column is ignored; comma or semicolon, as Excel saves it). The template is at `/admin/template.csv`. The import is all or nothing and repeats the limit checks inside the insert statement.
- Export: `/admin/members.csv` (same format as the import, so it doubles as a backup) and `/admin/members.json`. Cells that start with `=`, `+`, `-` or `@` get a leading apostrophe on export so spreadsheets do not read them as formulas; the import removes it. XLSX is not supported: it needs an extra library, and Excel opens and saves CSV.

### Rosters

`champion_stats`, `relics` and `champion_relics` (`packages/db/src/schema/champion-extras.ts`) hold the base stats, the relic catalog (text only) and the relics recommended for each champion, written by the mcoc.gg import.

`roster_entries` (`packages/db/src/schema/roster.ts`) holds the champions a member owns: member, champion, stars (1–7), rank (1–6), signature level (0–200) and ascension (0–4, 0 = none). There is one entry per member, champion and star level; saving the same combination again updates it. "Awakened" is not stored: in the game it is a signature level above 0. Entries belong to the **member**, not to an account, and are deleted with the member (`on delete cascade`).

The roster is personal. `canEditRoster` in `apps/web/src/features/roster/permissions.ts` is the single place that decides who may edit a member's roster: the member (through the linked account), the officers of the alliance and the hub admin. Everyone in the alliance can view every roster. `pnpm db:mock:reset` seeds the roster from the snapshot (see above), or 25 random champions per mock member with `--random`.
