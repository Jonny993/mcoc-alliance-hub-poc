/**
 * Imports the champion list from the MCOC Wiki into the database.
 *
 * Usage: pnpm --filter @mcoc/game-data import:champions [--dry-run]
 * Reads DATABASE_URL (falls back to the root .env). --dry-run fetches and prints, writes nothing.
 */
import { fileURLToPath } from "node:url";

import { createDatabase } from "@mcoc/db";

import { upsertChampions } from "../src/import";
import { fetchChampionPages, fetchSubcategories } from "../src/wiki/api";
import { selectChampions } from "../src/wiki/champions";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

const dryRun = process.argv.includes("--dry-run");

const groups = {
  tags: new Set([
    ...(await fetchSubcategories("Category:Champion Tags")),
    ...(await fetchSubcategories("Category:Origin")),
  ]),
  abilities: new Set(await fetchSubcategories("Category:Ability")),
};
const pages = await fetchChampionPages();
const { champions, skipped } = selectChampions(pages, groups);
console.warn(
  `Wiki: ${pages.length} pages in Category:Champion, ${champions.length} playable champions.`,
);
const reasons = Object.groupBy(skipped, (entry) => entry.reason);
for (const [reason, entries] of Object.entries(reasons)) {
  console.warn(`  skipped ${entries?.length ?? 0} (${reason})`);
}

// A broken source must never wipe or shrink the catalog: stop well before writing.
const MIN_EXPECTED = 300;
if (champions.length < MIN_EXPECTED) {
  console.error(
    `Only ${champions.length} champions found (expected at least ${MIN_EXPECTED}). Nothing written.`,
  );
  process.exit(1);
}

if (dryRun) {
  for (const champion of champions) {
    console.warn(`  ${champion.name} · ${champion.championClass} · ${champion.maxRarity ?? "?"}★`);
  }
  process.exit(0);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required (or pass --dry-run).");
  process.exit(1);
}

const written = await upsertChampions(createDatabase(url), champions);
console.warn(`Upserted ${written} champions into ${new URL(url).host}.`);
