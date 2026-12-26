/**
 * Imports stats, relics and recommended relics from mcoc.gg into the database, and fills the
 * tags and abilities (the source first, the wiki for what it lacks). Run it after `import:champions`.
 *
 * Usage: pnpm --filter @mcoc/game-data import:gg [--dry-run]
 * Reads DATABASE_URL (falls back to the root .env). --dry-run fetches and prints, writes nothing.
 */
import { fileURLToPath } from "node:url";

import { createDatabase } from "@mcoc/db";

import { restoreSnapshots } from "../src/assets/blob-store";
import { fetchGgFiles, fetchHowToPlay, fetchKits, saveGgPage } from "../src/gg/fetch";
import { importGgData } from "../src/gg/import";
import { parseGgData } from "../src/gg/parse";
import { createSnapshotStore } from "../src/snapshot/store";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

const dryRun = process.argv.includes("--dry-run");
// Saved copies of what the site served last time: used when it is down, kept in the private store.
const store = createSnapshotStore();
const restored = await restoreSnapshots(store);
if (restored > 0) console.warn(`Restored ${restored} saved copies from the private store.`);
const files = await fetchGgFiles(store);
const images = ((files.champions as { data?: { image?: string }[] }).data ?? []).flatMap((row) =>
  row.image ? [row.image] : [],
);
const data = parseGgData(
  files,
  await fetchHowToPlay(images, store),
  await fetchKits(images, store),
);
console.warn(`Saved ${await saveGgPage(store)} page files (styles, scripts, template).`);
console.warn(
  `mcoc.gg: ${data.stats.length} champions, ${data.relics.length} relics, ` +
    `${data.championRelics.length} with recommended relics.`,
);

// A broken source must never replace good data with an empty set: stop before writing.
if (data.stats.length < 300 || data.relics.length < 100) {
  console.error(
    "The source looks incomplete (expected 300+ champions and 100+ relics). Nothing written.",
  );
  process.exit(1);
}
if (dryRun) process.exit(0);

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required (or pass --dry-run).");
  process.exit(1);
}

const result = await importGgData(createDatabase(url), data);
console.warn(
  `Wrote ${result.stats} stat rows, ${result.relics} relics, relics for ${result.championRelics} champions, ${result.synergies} synergies, ` +
    `filled tags/abilities for ${result.filled} champions into ${new URL(url).host}.`,
);
if (result.unmatched.length > 0) {
  console.warn(`Not in the catalog (skipped): ${result.unmatched.join(", ")}`);
}
