/**
 * Development mock data: a fictitious alliance with 30 members (3 battlegroups of 10; one officer
 * per battlegroup; the admin is the owner account, not a member).
 *
 * Usage:
 *   pnpm --filter @mcoc/db db:mock:seed    create the mock alliance (refuses if an alliance exists)
 *   pnpm --filter @mcoc/db db:mock:add     SAFE: add the fictitious members (real names, no Telegram, max 10 per
 *                                          battlegroup) to the EXISTING alliance, each with every 7★
 *                                          champions at rank 5; deletes nothing. With --replace-old it first
 *                                          deletes the older made-up members (Aegis, Blaze, ...) after listing
 *                                          them and asking you to type "replace"
 *   pnpm --filter @mcoc/db db:mock:refill  replace the rosters of the fictitious members only (names in the
 *                                          mock lists) with every 7★ champion at rank 5. Real members,
 *                                          seasons, globals and defense are untouched; shows what it changes
 *                                          and asks for confirmation (--yes skips the question)
 *   pnpm --filter @mcoc/db db:mock:clear   delete the mock alliance and its members, nothing else
 *   pnpm --filter @mcoc/db db:mock:reset   DESTRUCTIVE: delete ALL alliances (members, rosters, seasons,
 *                                          globals, defense), then seed the mock. Lists what it wipes,
 *                                          saves a backup to .data/backups/ and asks for confirmation
 *                                          (pass --yes to skip the question)
 *   pnpm --filter @mcoc/db db:mock:snapshot  save the current alliance, members, rosters, seasons,
 *                                          globals and defense to .data/mock-snapshot.json
 *                                          (git-ignored: real names)
 *
 * When that snapshot exists, seed and reset use it instead of random data; add --random to ignore it.
 *
 * Reads DATABASE_URL (or the root .env). Meant for local and develop branches: it refuses to run on
 * a host listed in MOCK_PROTECTED_HOSTS (comma separated), and never touches other alliances.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

import { neon } from "@neondatabase/serverless";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

/** Same as `MEMBERS_PER_BATTLEGROUP` in the schema (not imported: this script runs as plain Node). */
const MEMBERS_PER_BATTLEGROUP = 10;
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
  /** Absent in snapshots taken before seasons existed. */
  seasons?: {
    number: number;
    kind: "season" | "off_season";
    startsOn: string | null;
    endsOn: string | null;
    plannedWars: number;
    currentTier: number;
    closedAt: string | null;
  }[];
  globals?: {
    seasonNumber: number;
    seasonKind: "season" | "off_season";
    side: "attack" | "defense";
    name: string;
    tag: string;
    /** Slugs of the champions picked by hand, so they survive another database. */
    championSlugs?: string[];
    lines: string[];
  }[];
  defenders?: {
    seasonNumber: number;
    seasonKind: "season" | "off_season";
    battlegroup: number;
    node: number;
    member: string;
    slug: string;
    stars: number;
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
const commands = ["seed", "add", "refill", "clear", "snapshot", "reset"];
if (!command || !commands.includes(command)) {
  console.error(`Usage: mock-alliance.ts ${commands.join("|")}`);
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

/** Whether the season tables exist (added by a later migration). */
async function hasSeasonTables(): Promise<boolean> {
  const rows = await sql`select 1 from information_schema.tables where table_name = 'seasons'`;
  return rows.length > 0;
}

/** Whether `season_globals` has the hand-picked champions column. */
async function hasGlobalChampions(): Promise<boolean> {
  const rows = await sql`
    select 1 from information_schema.columns
    where table_name = 'season_globals' and column_name = 'champion_ids'`;
  return rows.length > 0;
}

/** Whether `roster_entries` already has the estimated-value columns (added by a later migration). */
async function hasEstimatedColumns(): Promise<boolean> {
  const rows = await sql`
    select 1 from information_schema.columns
    where table_name = 'roster_entries' and column_name = 'rank_estimated'`;
  return rows.length > 0;
}

/** Reads the first alliance with its members, rosters, seasons, globals and defense. */
async function buildSnapshot(): Promise<Snapshot | undefined> {
  const alliances = await sql`select id, name from alliances order by id`;
  if (alliances.length === 0) return undefined;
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
  if (await hasSeasonTables()) {
    snapshot.seasons = (await sql`
      select number, kind::text as kind, starts_on::text as "startsOn", ends_on::text as "endsOn",
             planned_wars as "plannedWars", current_tier as "currentTier",
             closed_at::text as "closedAt"
      from seasons where alliance_id = ${allianceId} order by created_at, id`) as never;
    snapshot.globals = (
      (await hasGlobalChampions())
        ? await sql`
          select s.number as "seasonNumber", s.kind::text as "seasonKind", g.side::text as side,
                 g.name, g.tag, g.lines,
                 array(select c.slug from champions c where c.id = any(g.champion_ids)
                       order by c.slug) as "championSlugs"
          from season_globals g join seasons s on s.id = g.season_id
          where s.alliance_id = ${allianceId} order by s.id, g.side`
        : await sql`
          select s.number as "seasonNumber", s.kind::text as "seasonKind", g.side::text as side,
                 g.name, g.tag, g.lines
          from season_globals g join seasons s on s.id = g.season_id
          where s.alliance_id = ${allianceId} order by s.id, g.side`
    ) as never;
    snapshot.defenders = (await sql`
      select s.number as "seasonNumber", s.kind::text as "seasonKind", d.battlegroup, d.node,
             m.in_game_name as member, c.slug, d.stars
      from season_defenders d
      join seasons s on s.id = d.season_id
      join alliance_members m on m.id = d.member_id
      join champions c on c.id = d.champion_id
      where s.alliance_id = ${allianceId} order by s.id, d.battlegroup, d.node`) as never;
  }
  return snapshot;
}

function writeSnapshot(snapshot: Snapshot, file: string): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(snapshot, null, 2)}\n`);
}

/** Restores seasons, globals and defense from a snapshot into the new alliance. */
async function restoreSeasons(snapshot: Snapshot, allianceId: number): Promise<void> {
  if (!snapshot.seasons?.length || !(await hasSeasonTables())) return;
  await sql`
    insert into seasons (alliance_id, number, kind, starts_on, ends_on, planned_wars, current_tier,
                         closed_at)
    select ${allianceId}, s.number, s.kind::season_kind, s."startsOn"::date, s."endsOn"::date,
           s."plannedWars", s."currentTier", s."closedAt"::timestamptz
    from jsonb_to_recordset(${JSON.stringify(snapshot.seasons)}::jsonb)
      as s(number int, kind text, "startsOn" text, "endsOn" text, "plannedWars" smallint,
           "currentTier" smallint, "closedAt" text)`;
  const globalRows = JSON.stringify(snapshot.globals ?? []);
  if (await hasGlobalChampions()) {
    await sql`
      insert into season_globals (season_id, side, name, tag, lines, champion_ids)
      select s.id, g.side::global_side, g.name, g.tag,
             array(select jsonb_array_elements_text(g.lines)),
             array(select c.id from champions c
                   where c.slug in (select jsonb_array_elements_text(coalesce(g."championSlugs", '[]'::jsonb))))
      from jsonb_to_recordset(${globalRows}::jsonb)
        as g("seasonNumber" int, "seasonKind" text, side text, name text, tag text, lines jsonb,
             "championSlugs" jsonb)
      join seasons s on s.alliance_id = ${allianceId} and s.number = g."seasonNumber"
        and s.kind::text = g."seasonKind"`;
  } else {
    await sql`
      insert into season_globals (season_id, side, name, tag, lines)
      select s.id, g.side::global_side, g.name, g.tag,
             array(select jsonb_array_elements_text(g.lines))
      from jsonb_to_recordset(${globalRows}::jsonb)
        as g("seasonNumber" int, "seasonKind" text, side text, name text, tag text, lines jsonb)
      join seasons s on s.alliance_id = ${allianceId} and s.number = g."seasonNumber"
        and s.kind::text = g."seasonKind"`;
  }
  const defenders = await sql`
    insert into season_defenders (season_id, battlegroup, node, member_id, champion_id, stars)
    select s.id, d.battlegroup, d.node, m.id, c.id, d.stars
    from jsonb_to_recordset(${JSON.stringify(snapshot.defenders ?? [])}::jsonb)
      as d("seasonNumber" int, "seasonKind" text, battlegroup smallint, node smallint,
           member text, slug text, stars smallint)
    join seasons s on s.alliance_id = ${allianceId} and s.number = d."seasonNumber"
      and s.kind::text = d."seasonKind"
    join alliance_members m on m.alliance_id = ${allianceId}
      and lower(m.in_game_name) = lower(d.member)
    join champions c on c.slug = d.slug
    returning id`;
  console.warn(
    `Restored ${snapshot.seasons.length} season(s), ${snapshot.globals?.length ?? 0} global(s) and ` +
      `${defenders.length} defender(s).`,
  );
}

/** Real in-game names of the alliance (names only: no Telegram), by battlegroup. */
const FAKE_NAMES = [
  [
    "DoB16",
    "Eli Z Spartacus",
    "Vascgo",
    "Milos Feast",
    "SJP~7",
    "Azgamingbat23",
    "RAYS-IW",
    "Evil Frenchman",
    "Chico Haze",
  ],
  [
    "ItzSLip",
    "GOAT",
    "Shinkyuu",
    "Mr Vacuum",
    "Doom Slap",
    "Shaqobe",
    "SmellyStinkhole",
    "Aditya9",
    "Loca82",
    "RA-1005",
  ],
  [
    "Vacuum II",
    "phraegius",
    "Thompson710",
    "Thobeikzhen",
    "LUV MUSL",
    "Secretagentman",
    "TimmyBlack",
    "KB24~4",
    "cayyyz",
    "ShredderN7",
  ],
];

/** Names of the older made-up mock members, removed only with `add --replace-old`. */
const OLD_FAKE_NAMES = [
  ["Aegis", "Blaze", "Cinder", "Drift", "Ember", "Flux", "Gale", "Hex", "Ion", "Jolt"],
  ["Kestrel", "Lynx", "Mirage", "Nova", "Onyx", "Pulse", "Quill", "Rune", "Sable", "Talon"],
  ["Umbra", "Vortex", "Wraith", "Xenon", "Yonder", "Zephyr", "Argo", "Boreal", "Cobalt", "Dusk"],
];

/** Every fictitious member gets all the champions that exist at 7★, all at rank 5. */
const MOCK_RANK = 5;
const MOCK_SIGNATURE = 200;
/** Ascension of the champions that can ascend (the wiki `ascendable` flag); the others stay at 0. */
const MOCK_ASCENSION = 2;

/**
 * Gives each member every champion that exists at 7★ (`max_rarity = 7`), at rank 5,
 * signature 200 and ascension A2 when the champion can ascend (`champions.ascendable`, from the wiki; unknown counts as no). Existing roster rows of those members are left alone.
 */
async function mockRosters(memberIds: number[]): Promise<number> {
  const rows = await sql`
    insert into roster_entries (member_id, champion_id, stars, rank, signature, ascension)
    select m.id, c.id, 7, ${MOCK_RANK}, ${MOCK_SIGNATURE},
           case when c.ascendable then ${MOCK_ASCENSION} else 0 end
    from alliance_members m
    cross join lateral (
      select id, ascendable from champions where max_rarity = 7
    ) c
    where m.id = any(${memberIds}::int[])
    on conflict do nothing
    returning id`;
  return rows.length;
}

async function seed(): Promise<void> {
  const [created] = await sql`
    insert into alliances (name, tag, slug)
    select ${MOCK_NAME}, 'MOCK', 'mock' where not exists (select 1 from alliances)
    returning id`;
  if (!created) {
    console.error(
      "An alliance already exists: use db:mock:add to add fake members to it, db:mock:clear to remove " +
        "the mock one, or db:mock:reset to wipe everything.",
    );
    process.exit(1);
  }
  const snapshot: Snapshot | undefined =
    !forceRandom && existsSync(SNAPSHOT_FILE)
      ? (JSON.parse(readFileSync(SNAPSHOT_FILE, "utf8")) as Snapshot)
      : undefined;
  let rosters: number;
  if (snapshot) {
    console.warn(`Using the snapshot taken ${snapshot.takenAt} (pass --random to ignore it).`);
    for (const member of snapshot.members) {
      await sql`
        insert into alliance_members (alliance_id, in_game_name, telegram_name, battlegroup, role)
        values (${created.id}, ${member.inGameName}, ${member.telegramName},
                ${member.battlegroup}::smallint, ${member.role}::member_role)`;
    }
    // Champions are matched by slug, which is the same on every database branch.
    const inserted = await sql`
      insert into roster_entries (member_id, champion_id, stars, rank, signature, ascension)
      select m.id, c.id, r.stars, r.rank, r.signature, r.ascension
      from jsonb_to_recordset(${JSON.stringify(snapshot.roster)}::jsonb)
        as r(member text, slug text, stars smallint, rank smallint, signature smallint,
             ascension smallint)
      join alliance_members m
        on m.alliance_id = ${created.id} and lower(m.in_game_name) = lower(r.member)
      join champions c on c.slug = r.slug
      returning id`;
    rosters = inserted.length;
    if (rosters > 0 && (await hasEstimatedColumns())) {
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
    const skipped = snapshot.roster.length - rosters;
    if (skipped > 0) console.warn(`${skipped} roster entries skipped (champion not imported).`);
    await restoreSeasons(snapshot, created.id as number);
  } else {
    const ids: number[] = [];
    for (const [index, group] of FAKE_NAMES.entries()) {
      for (const [position, name] of group.entries()) {
        // The first member of each battlegroup is an officer.
        const role = position === 0 ? "officer" : "member";
        const [row] = await sql`
          insert into alliance_members (alliance_id, in_game_name, telegram_name, battlegroup, role)
          values (${created.id}, ${name}, null, ${index + 1}::smallint, ${role}::member_role)
          returning id`;
        ids.push(row!.id as number);
      }
    }
    rosters = await mockRosters(ids);
  }
  console.warn(
    `Mock alliance created with ${snapshot ? snapshot.members.length : 30} members and ${rosters} roster entries` +
      (rosters === 0 ? " (import the champions first for rosters)." : "."),
  );
}

/** Asks the user to type `word`, unless `--yes` was passed. Exits when not confirmed. */
async function confirm(word: string): Promise<void> {
  if (process.argv.includes("--yes")) return;
  if (!process.stdin.isTTY) {
    console.error("Not an interactive terminal: pass --yes to confirm.");
    process.exit(1);
  }
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  const answer = await rl.question(`Type "${word}" to continue: `);
  rl.close();
  if (answer.trim() !== word) {
    console.warn("Cancelled. Nothing was changed.");
    process.exit(1);
  }
}

/**
 * Adds the fictitious members (real names, no Telegram) to the existing alliance, each with a mock
 * roster. Never deletes or updates anything, unless `--replace-old` is passed: that first deletes
 * the older made-up members (Aegis, Blaze, ...) after listing them and asking for confirmation.
 */
async function add(): Promise<void> {
  const [alliance] = await sql`select id, name from alliances order by id limit 1`;
  if (!alliance) {
    console.error("There is no alliance yet: create one in /admin first (or run db:mock:seed).");
    process.exit(1);
  }
  if (process.argv.includes("--replace-old")) {
    const old = new Set(OLD_FAKE_NAMES.flat().map((name) => name.toLowerCase()));
    const found = (
      await sql`
        select m.id, m.in_game_name as name, m.battlegroup,
               (select count(*) from roster_entries r where r.member_id = m.id)::int as roster
        from alliance_members m where m.alliance_id = ${alliance.id} order by m.battlegroup, m.id`
    ).filter((member) => old.has((member.name as string).toLowerCase()));
    if (found.length > 0) {
      const defenders = (await hasSeasonTables())
        ? ((
            await sql`
              select count(*)::int as n from season_defenders
              where member_id = any(${found.map((member) => member.id as number)}::int[])`
          )[0]!.n as number)
        : 0;
      console.warn(
        `\n${found.length} older made-up member(s) will be DELETED, with their rosters` +
          ` and ${defenders} defender placement(s):\n` +
          found
            .map(
              (member) =>
                `  BG${member.battlegroup} ${member.name} (${member.roster} roster entries)`,
            )
            .join("\n") +
          "\nReal members, seasons and globals are not touched.\n",
      );
      await confirm("replace");
      await sql`delete from alliance_members where id = any(${found.map((member) => member.id as number)}::int[])`;
    } else {
      console.warn("No older made-up member found: nothing to delete.");
    }
  }
  const members = await sql`
    select lower(in_game_name) as name, battlegroup from alliance_members
    where alliance_id = ${alliance.id}`;
  const taken = new Set(members.map((member) => member.name as string));
  const ids: number[] = [];
  const noRoom: string[] = [];
  for (const [index, group] of FAKE_NAMES.entries()) {
    const battlegroup = index + 1;
    let count = members.filter((member) => member.battlegroup === battlegroup).length;
    for (const name of group) {
      if (taken.has(name.toLowerCase())) continue;
      if (count >= MEMBERS_PER_BATTLEGROUP) {
        noRoom.push(`BG${battlegroup} ${name}`);
        continue;
      }
      const [row] = await sql`
        insert into alliance_members (alliance_id, in_game_name, telegram_name, battlegroup, role)
        values (${alliance.id}, ${name}, null, ${battlegroup}::smallint, 'member'::member_role)
        returning id`;
      ids.push(row!.id as number);
      count += 1;
    }
  }
  const rosters = ids.length > 0 ? await mockRosters(ids) : 0;
  console.warn(
    `Added ${ids.length} fictitious member(s) and ${rosters} roster entries to "${alliance.name}". ` +
      "Nothing was deleted." +
      (ids.length > 0 && rosters === 0
        ? " No 7★ champion found: import the champions first to get rosters."
        : ""),
  );
  if (noRoom.length > 0) {
    console.warn(
      `Not added, battlegroup full (${MEMBERS_PER_BATTLEGROUP} max): ${noRoom.join(", ")}. ` +
        "Move or remove someone in /admin, then run this again.",
    );
  }
}

/** Rebuilds the rosters of the fictitious members only (names in the mock lists). */
async function refill(): Promise<void> {
  const [alliance] = await sql`select id, name from alliances order by id limit 1`;
  if (!alliance) {
    console.error("There is no alliance yet.");
    process.exit(1);
  }
  const fake = new Set(FAKE_NAMES.flat().map((name) => name.toLowerCase()));
  const members = await sql`
    select m.id, m.in_game_name as name,
           (select count(*) from roster_entries r where r.member_id = m.id)::int as roster
    from alliance_members m where m.alliance_id = ${alliance.id} order by m.battlegroup, m.id`;
  const targets = members.filter((member) => fake.has((member.name as string).toLowerCase()));
  if (targets.length === 0) {
    console.warn("No fictitious member found: run db:mock:add first. Nothing changed.");
    return;
  }
  console.warn(
    `\nRosters of ${targets.length} fictitious member(s) will be REPLACED, each with ` +
      `every 7★ champion at rank ${MOCK_RANK}:\n` +
      targets.map((member) => `  ${member.name}: ${member.roster} entries now`).join("\n") +
      "\nReal members, seasons, globals and defense are not touched.\n",
  );
  await confirm("refill");
  const ids = targets.map((member) => member.id as number);
  await sql`delete from roster_entries where member_id = any(${ids}::int[])`;
  const rosters = await mockRosters(ids);
  console.warn(`Done: ${rosters} roster entries for ${ids.length} fictitious member(s).`);
}

/** Lists what a wipe removes, saves a backup and asks for confirmation. */
async function reset(): Promise<void> {
  const [counts] = await sql`
    select (select count(*) from alliances)::int as alliances,
           (select count(*) from alliance_members)::int as members,
           (select count(*) from roster_entries)::int as rosters`;
  const seasons = (await hasSeasonTables())
    ? (
        await sql`
          select (select count(*) from seasons)::int as seasons,
                 (select count(*) from season_globals)::int as globals,
                 (select count(*) from season_defenders)::int as defenders`
      )[0]!
    : { seasons: 0, globals: 0, defenders: 0 };
  console.warn(
    `\nThis will DELETE EVERYTHING in the alliance tables of ${host}:\n` +
      `  ${counts!.alliances} alliance(s), ${counts!.members} member(s), ${counts!.rosters} roster entries,\n` +
      `  ${seasons.seasons} season(s), ${seasons.globals} global(s), ${seasons.defenders} defender(s).\n`,
  );
  const snapshot = await buildSnapshot();
  if (snapshot) {
    const backup = fileURLToPath(
      new URL(
        `../../../.data/backups/before-reset-${new Date().toISOString().replaceAll(":", "-")}.json`,
        import.meta.url,
      ),
    );
    writeSnapshot(snapshot, backup);
    console.warn(`A backup of the first alliance was saved to ${backup}`);
  }
  if (!process.argv.includes("--yes")) {
    if (!process.stdin.isTTY) {
      console.error("Not an interactive terminal: pass --yes to confirm the wipe.");
      process.exit(1);
    }
    const rl = createInterface({ input: process.stdin, output: process.stderr });
    const answer = await rl.question('Type "wipe" to continue: ');
    rl.close();
    if (answer.trim() !== "wipe") {
      console.warn("Cancelled. Nothing was deleted.");
      process.exit(1);
    }
  }
  const removed = await sql`delete from alliances returning id`;
  console.warn(`${removed.length} alliance(s) removed with everything attached.`);
  await seed();
}

if (command === "snapshot") {
  const snapshot = await buildSnapshot();
  if (!snapshot) {
    console.error("There is no alliance to save.");
    process.exit(1);
  }
  writeSnapshot(snapshot, SNAPSHOT_FILE);
  console.warn(
    `Saved ${snapshot.members.length} members, ${snapshot.roster.length} roster entries, ` +
      `${snapshot.seasons?.length ?? 0} season(s) and ${snapshot.defenders?.length ?? 0} defender(s) to ` +
      ".data/mock-snapshot.json (git-ignored). db:mock:seed and db:mock:reset use it from now on.",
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
} else if (command === "add") {
  await add();
} else if (command === "refill") {
  await refill();
} else if (command === "reset") {
  await reset();
} else {
  await seed();
}
