/**
 * Development mock data: a fictitious alliance with 30 members (3 battlegroups of 10; one officer
 * per battlegroup; the admin is the owner account, not a member).
 *
 * Usage:
 *   pnpm --filter @mcoc/db db:mock:seed    create the mock alliance (refuses if an alliance exists)
 *   pnpm --filter @mcoc/db db:mock:clear   delete the mock alliance and its members, nothing else
 *   pnpm --filter @mcoc/db db:mock:reset   delete ALL alliances and members, then seed the mock
 *
 * Reads DATABASE_URL (or the root .env). Meant for local and develop branches: it refuses to run on
 * a host listed in MOCK_PROTECTED_HOSTS (comma separated), and never touches other alliances.
 */
import { fileURLToPath } from "node:url";

import { neon } from "@neondatabase/serverless";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

const MOCK_NAME = "Mock Alliance (dev)";
const command = process.argv[2];
const everything = process.argv.includes("--all");

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required.");
  process.exit(1);
}
if (command !== "seed" && command !== "clear") {
  console.error("Usage: mock-alliance.ts seed|clear");
  process.exit(1);
}

const host = new URL(url).host;
const protectedHosts = (process.env.MOCK_PROTECTED_HOSTS ?? "").split(",").filter(Boolean);
if (protectedHosts.includes(host)) {
  console.error(`Refusing to run on protected host ${host}.`);
  process.exit(1);
}

const sql = neon(url);
console.warn(`${command === "seed" ? "Seeding" : "Clearing"} the mock alliance on ${host} ...`);

if (command === "clear") {
  const removed = everything
    ? await sql`delete from alliances returning id`
    : await sql`delete from alliances where name = ${MOCK_NAME} returning id`;
  console.warn(
    removed.length
      ? `${removed.length} alliance(s) removed with their members.`
      : "No alliance found to remove.",
  );
} else {
  const [created] = await sql`
    insert into alliances (name)
    select ${MOCK_NAME} where not exists (select 1 from alliances)
    returning id`;
  if (!created) {
    console.error(
      "An alliance already exists: run db:mock:clear first, or db:mock:reset to wipe everything.",
    );
    process.exit(1);
  }
  const names = [
    ["Aegis", "Blaze", "Cinder", "Drift", "Ember", "Flux", "Gale", "Hex", "Ion", "Jolt"],
    ["Kestrel", "Lynx", "Mirage", "Nova", "Onyx", "Pulse", "Quill", "Rune", "Sable", "Talon"],
    ["Umbra", "Vortex", "Wraith", "Xenon", "Yonder", "Zephyr", "Argo", "Boreal", "Cobalt", "Dusk"],
  ];
  for (const [index, group] of names.entries()) {
    const battlegroup = index + 1;
    for (const [position, name] of group.entries()) {
      // The first member of each battlegroup is an officer.
      const role = position === 0 ? "officer" : "member";
      await sql`
        insert into alliance_members (alliance_id, in_game_name, telegram_name, battlegroup, role)
        values (${created.id}, ${name}, ${`${name.toLowerCase()}_tg`}, ${battlegroup}::smallint, ${role}::member_role)`;
    }
  }
  // A random roster of 25 champions per member, when the champions are imported.
  const rosters = await sql`
    insert into roster_entries (member_id, champion_id, stars, rank, signature, ascension)
    select m.id, c.id, c.stars, 1 + floor(random() * 5)::int, (floor(random() * 11) * 20)::int,
           floor(random() * 3)::int
    from alliance_members m
    cross join lateral (
      select id, least(coalesce(max_rarity, 6), case when random() < 0.5 then 7 else 6 end) as stars
      from champions order by random() limit 25
    ) c
    where m.alliance_id = ${created.id}
    returning id`;
  console.warn(
    `Mock alliance created with 30 members and ${rosters.length} roster entries` +
      (rosters.length === 0 ? " (import the champions first for rosters)." : "."),
  );
}
