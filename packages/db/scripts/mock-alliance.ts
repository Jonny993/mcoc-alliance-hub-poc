/**
 * Development mock data: a fictitious alliance with 30 members (3 battlegroups of 10; one officer
 * per battlegroup; the admin is the owner account, not a member).
 *
 * Usage:
 *   pnpm --filter @mcoc/db db:mock:seed    create the mock alliance (refuses if an alliance exists)
 *   pnpm --filter @mcoc/db db:mock:clear   delete the mock alliance and its members, nothing else
 *   pnpm --filter @mcoc/db db:mock:reset   delete ALL alliances and members, then seed the mock
 *   pnpm --filter @mcoc/db db:mock:snapshot  save the current alliance, members and rosters to
 *                                          .data/mock-snapshot.json (git-ignored: real names)
 *
 * When that snapshot exists, seed and reset use it instead of random data; add --random to ignore it.
 *
 * Reads DATABASE_URL (or the root .env). Meant for local and develop branches: it refuses to run on
 * a host listed in MOCK_PROTECTED_HOSTS (comma separated), and never touches other alliances.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { neon } from "@neondatabase/serverless";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

const MOCK_NAME = "Mock Alliance (dev)";
/** Real names and rosters: private, so it lives in the git-ignored `.data/` folder. */
const SNAPSHOT_FILE = fileURLToPath(new URL("../../../.data/mock-snapshot.json", import.meta.url));

interface Snapshot {
  takenAt: string;
  members: {
    inGameName: string;
    telegramName: string | null;
    battlegroup: number;
    role: "officer" | "member";
  }[];
  roster: {
    member: string;
    slug: string;
    stars: number;
    rank: number;
    signature: number;
    ascension: number;
    rankEstimated?: boolean;
    signatureEstimated?: boolean;
  }[];
}
const command = process.argv[2];
const everything = process.argv.includes("--all");
const forceRandom = process.argv.includes("--random");

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required.");
  process.exit(1);
}
if (command !== "seed" && command !== "clear" && command !== "snapshot") {
  console.error("Usage: mock-alliance.ts seed|clear|snapshot");
  process.exit(1);
}

const host = new URL(url).host;
const protectedHosts = (process.env.MOCK_PROTECTED_HOSTS ?? "").split(",").filter(Boolean);
if (protectedHosts.includes(host)) {
  console.error(`Refusing to run on protected host ${host}.`);
  process.exit(1);
}

const sql = neon(url);
console.warn(`Running ${command} on ${host} ...`);

/** Whether `roster_entries` already has the estimated-value columns (added by a later migration). */
async function hasEstimatedColumns(): Promise<boolean> {
  const rows = await sql`
    select 1 from information_schema.columns
    where table_name = 'roster_entries' and column_name = 'rank_estimated'`;
  return rows.length > 0;
}

if (command === "snapshot") {
  const alliances = await sql`select id, name from alliances order by id`;
  if (alliances.length === 0) {
    console.error("There is no alliance to save.");
    process.exit(1);
  }
  if (alliances.length > 1) {
    console.warn(`${alliances.length} alliances found: saving the first (${alliances[0]!.name}).`);
  }
  const allianceId = alliances[0]!.id as number;
  const estimated = await hasEstimatedColumns();
  const members = await sql`
    select in_game_name as "inGameName", telegram_name as "telegramName", battlegroup,
           role::text as role
    from alliance_members where alliance_id = ${allianceId}
    order by battlegroup, role desc, in_game_name`;
  const roster = estimated
    ? await sql`
        select m.in_game_name as member, c.slug, r.stars, r.rank, r.signature, r.ascension,
               r.rank_estimated as "rankEstimated", r.signature_estimated as "signatureEstimated"
        from roster_entries r
        join alliance_members m on m.id = r.member_id
        join champions c on c.id = r.champion_id
        where m.alliance_id = ${allianceId}
        order by m.in_game_name, c.slug, r.stars`
    : await sql`
        select m.in_game_name as member, c.slug, r.stars, r.rank, r.signature, r.ascension
        from roster_entries r
        join alliance_members m on m.id = r.member_id
        join champions c on c.id = r.champion_id
        where m.alliance_id = ${allianceId}
        order by m.in_game_name, c.slug, r.stars`;
  const snapshot = { takenAt: new Date().toISOString(), members, roster } as unknown as Snapshot;
  mkdirSync(dirname(SNAPSHOT_FILE), { recursive: true });
  writeFileSync(SNAPSHOT_FILE, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.warn(
    `Saved ${members.length} members and ${roster.length} roster entries to .data/mock-snapshot.json ` +
      "(git-ignored). db:mock:seed and db:mock:reset use it from now on.",
  );
} else if (command === "clear") {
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
  const snapshot: Snapshot | undefined =
    !forceRandom && existsSync(SNAPSHOT_FILE)
      ? (JSON.parse(readFileSync(SNAPSHOT_FILE, "utf8")) as Snapshot)
      : undefined;
  let rosters: unknown[];
  if (snapshot) {
    console.warn(`Using the snapshot taken ${snapshot.takenAt} (pass --random to ignore it).`);
    for (const member of snapshot.members) {
      await sql`
        insert into alliance_members (alliance_id, in_game_name, telegram_name, battlegroup, role)
        values (${created.id}, ${member.inGameName}, ${member.telegramName},
                ${member.battlegroup}::smallint, ${member.role}::member_role)`;
    }
    // Champions are matched by slug, which is the same on every database branch.
    rosters = await sql`
      insert into roster_entries (member_id, champion_id, stars, rank, signature, ascension)
      select m.id, c.id, r.stars, r.rank, r.signature, r.ascension
      from jsonb_to_recordset(${JSON.stringify(snapshot.roster)}::jsonb)
        as r(member text, slug text, stars smallint, rank smallint, signature smallint,
             ascension smallint)
      join alliance_members m
        on m.alliance_id = ${created.id} and lower(m.in_game_name) = lower(r.member)
      join champions c on c.slug = r.slug
      returning id`;
    if (rosters.length > 0 && (await hasEstimatedColumns())) {
      await sql`
        update roster_entries e
        set rank_estimated = coalesce(r."rankEstimated", false),
            signature_estimated = coalesce(r."signatureEstimated", false)
        from jsonb_to_recordset(${JSON.stringify(snapshot.roster)}::jsonb)
          as r(member text, slug text, stars smallint, "rankEstimated" boolean,
               "signatureEstimated" boolean)
        join alliance_members m
          on m.alliance_id = ${created.id} and lower(m.in_game_name) = lower(r.member)
        join champions c on c.slug = r.slug
        where e.member_id = m.id and e.champion_id = c.id and e.stars = r.stars`;
    }
    const skipped = snapshot.roster.length - rosters.length;
    if (skipped > 0) console.warn(`${skipped} roster entries skipped (champion not imported).`);
  } else {
    const names = [
      ["Aegis", "Blaze", "Cinder", "Drift", "Ember", "Flux", "Gale", "Hex", "Ion", "Jolt"],
      ["Kestrel", "Lynx", "Mirage", "Nova", "Onyx", "Pulse", "Quill", "Rune", "Sable", "Talon"],
      [
        "Umbra",
        "Vortex",
        "Wraith",
        "Xenon",
        "Yonder",
        "Zephyr",
        "Argo",
        "Boreal",
        "Cobalt",
        "Dusk",
      ],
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
    rosters = await sql`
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
  }
  console.warn(
    `Mock alliance created with ${snapshot ? snapshot.members.length : 30} members and ${rosters.length} roster entries` +
      (rosters.length === 0 ? " (import the champions first for rosters)." : "."),
  );
}
