/**
 * Adds the fight videos listed in a private CSV to an alliance. Only adds: never deletes or changes
 * a video, and running it twice adds nothing (a YouTube id already in the alliance is skipped).
 *
 * Usage:
 *   pnpm db:videos:import                  reads data/fight-videos.csv (in the repo)
 *   pnpm db:videos:import --alliance <slug>  the alliance to add to (default: the first one)
 *   pnpm db:videos:import --all            every active (not archived) alliance
 *   pnpm db:videos:import --dry-run        shows what it would add, writes nothing
 *   pnpm db:videos:import --file <path>
 *
 * CSV columns (header required): video_url, attacker, att_stars, att_rank, att_asc, defender,
 * def_stars, def_rank, def_asc, node. Champions are found by name, ignoring case and symbols; rows
 * whose champion is unknown or that have no node are listed and skipped. Season and tier stay empty.
 *
 * Reads DATABASE_URL (or the root .env). Refuses to run on a host listed in MOCK_PROTECTED_HOSTS.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { neon } from "@neondatabase/serverless";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

const args = process.argv.slice(2);
const option = (name: string) => {
  const at = args.indexOf(name);
  return at === -1 ? undefined : args[at + 1];
};
const dryRun = args.includes("--dry-run");
const file =
  option("--file") ?? fileURLToPath(new URL("../../../data/fight-videos.csv", import.meta.url));

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required.");
  process.exit(1);
}
const host = new URL(url).host;
if ((process.env.MOCK_PROTECTED_HOSTS ?? "").split(",").filter(Boolean).includes(host)) {
  console.error(`Refusing to run on protected host ${host}.`);
  process.exit(1);
}
if (!existsSync(file)) {
  console.error(`File not found: ${file}`);
  process.exit(1);
}

const key = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const number = (text: string | undefined): number | null => {
  const value = Number((text ?? "").replace(/[^0-9]/g, ""));
  return text && Number.isFinite(value) && /[0-9]/.test(text) ? value : null;
};
/** "A2" is 2; a bare "Ascended" is A1 (Jonathan's rule). */
const ascension = (text: string | undefined) =>
  /^ascended$/i.test((text ?? "").trim()) ? 1 : number(text);
const youtubeId = (link: string) =>
  /[?&]v=([\w-]{11})/.exec(link)?.[1] ?? /youtu\.be\/([\w-]{11})/.exec(link)?.[1];

/** Splits one CSV line, understanding double quotes. */
function cells(line: string): string[] {
  const out: string[] = [];
  let current = "";
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) {
      out.push(current);
      current = "";
    } else current += char;
  }
  out.push(current);
  return out;
}

const [header, ...lines] = readFileSync(file, "utf8")
  .split(/\r?\n/)
  .filter((line) => line.trim());
const columns = cells(header ?? "");
const rows = lines.map((line) =>
  Object.fromEntries(cells(line).map((cell, i) => [columns[i], cell])),
);

const sql = neon(url);
console.warn(`${dryRun ? "Dry run" : "Importing"} ${rows.length} rows on ${host} ...`);

const slug = option("--alliance");
const every = args.includes("--all");
// One alliance (by slug), every active one (--all), or the first.
const targets = every
  ? await sql`select id, name from alliances where archived_at is null order by id`
  : slug
    ? await sql`select id, name from alliances where slug = ${slug}`
    : await sql`select id, name from alliances order by id limit 1`;
if (targets.length === 0) {
  console.error("Alliance not found.");
  process.exit(1);
}
const champions = await sql`select id, name from champions`;
const byName = new Map(champions.map((row) => [key(String(row.name)), Number(row.id)]));
// The short names of the video titles that differ from the catalogue, each with one clear champion.
const aliases: Record<string, string> = {
  "Immortal Abomination": "Abomination (Immortal)",
  Maestro: "Maestro (Cosmic)",
  "Deathless Thanos": "Thanos (Deathless)",
  "Future Antman": "Ant-Man (Future)",
  Negasonic: "Negasonic Teenage Warhead",
  "Spider Woman": "Spider-Woman (Jessica Drew)",
  "Weapon X": "Wolverine (Weapon X)",
  "Wolverine X": "Wolverine (Weapon X)",
  "Storm X": "Storm (Pyramid X)",
  Elsa: "Elsa Bloodstone",
  Werewolf: "Werewolf By Night",
};
for (const [short, full] of Object.entries(aliases)) {
  const id = byName.get(key(full));
  if (id !== undefined && !byName.has(key(short))) byName.set(key(short), id);
}

for (const alliance of targets) {
  const known = new Set(
    (await sql`select youtube_id from fight_videos where alliance_id = ${alliance.id}`).map((row) =>
      String(row.youtube_id),
    ),
  );
  let added = 0;
  const skipped: string[] = [];
  for (const row of rows) {
    const id = youtubeId(row.video_url ?? "");
    const attacker = byName.get(key(row.attacker ?? ""));
    const defender = byName.get(key(row.defender ?? ""));
    const node = number(row.node);
    if (!id || !attacker || !defender || !node || node < 1 || node > 50) {
      skipped.push(
        `${row.video_url}: ${!id ? "no link" : !attacker ? `unknown counter "${row.attacker}"` : !defender ? `unknown defender "${row.defender}"` : "no node"}`,
      );
      continue;
    }
    if (known.has(id)) continue;
    known.add(id);
    added += 1;
    if (dryRun) continue;
    await sql`
      insert into fight_videos (
        alliance_id, youtube_id, defender_champion_id, attacker_champion_id,
        defender_stars, defender_rank, defender_ascension,
        attacker_stars, attacker_rank, attacker_ascension, node, added_by_name
      ) values (
        ${alliance.id}, ${id}, ${defender}, ${attacker},
        ${number(row.def_stars)}, ${number(row.def_rank)}, ${ascension(row.def_asc)},
        ${number(row.att_stars)}, ${number(row.att_rank)}, ${ascension(row.att_asc)}, ${node}, 'Imported'
      )`;
  }
  console.warn(
    `${dryRun ? "Would add" : "Added"} ${added} videos to "${alliance.name}" (${rows.length - added - skipped.length} already there).`,
  );
  if (skipped.length) console.warn(`Skipped ${skipped.length}:\n- ${skipped.join("\n- ")}`);
}
