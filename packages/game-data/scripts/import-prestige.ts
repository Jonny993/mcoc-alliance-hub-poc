/**
 * Imports the prestige inputs of every champion into the database.
 *
 * Usage: pnpm --filter @mcoc/game-data import:prestige [--dry-run]
 * Reads DATABASE_URL (falls back to the root .env). --dry-run downloads and checks, writes nothing.
 *
 * Downloads one file per champion, one at a time with a pause between them, and sends the stored
 * entity tag so unchanged files are not downloaded again. Never deletes anything, and writes nothing
 * when the data fails its sanity checks. What the server serves is also kept as a saved copy
 * (`kabam-prestige.json`, sent to the private Blob store by `assets:upload`), used when the server
 * is down or a file fails.
 */
import { fileURLToPath } from "node:url";

import { createDatabase } from "@mcoc/db";

import { PRESTIGE_ALIASES } from "../src/prestige/aliases";
import { calculatePrestige, maxPrestige } from "../src/prestige/calculate";
import { loadCatalog, loadEtags, saveChampion, saveShared } from "../src/prestige/import";
import { matchChampions } from "../src/prestige/match";
import { readPrestigeSnapshot, writePrestigeSnapshot } from "../src/prestige/snapshot";
import {
  REQUEST_DELAY_MS,
  fetchChampionListRaw,
  fetchChampionRaw,
  fetchSharedRaw,
  parseChampion,
  parseChampionList,
  parseShared,
  sleep,
} from "../src/prestige/source";
import { restoreSnapshots } from "../src/assets/blob-store";
import { createSnapshotStore } from "../src/snapshot/store";
import type { PrestigeChampion, PrestigeShared } from "../src/prestige/types";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

const dryRun = process.argv.includes("--dry-run");
const url = process.env.DATABASE_URL;
if (!dryRun && !url) {
  console.error("DATABASE_URL is required (or pass --dry-run).");
  process.exit(1);
}
const db = url ? createDatabase(url) : null;

// A broken source must never shrink the data: stop well before writing.
const MIN_MODIFIERS = 1000;
const MIN_MATCHED = 250;
const MAX_BAD_SHARE = 0.05;

const store = createSnapshotStore();
const restored = await restoreSnapshots(store);
if (restored > 0) console.warn(`Restored ${restored} saved copies from the private store.`);
const saved = await readPrestigeSnapshot(store);

/** The server's answer, or the saved copy when the server fails. */
async function sourceOrCopy<T>(
  name: string,
  load: () => Promise<unknown>,
  copy: unknown,
  parse: (raw: unknown) => T,
): Promise<{ raw: unknown; value: T }> {
  try {
    const raw = await load();
    return { raw, value: parse(raw) };
  } catch (error) {
    if (copy === undefined) throw error;
    console.warn(
      `${name}: ${error instanceof Error ? error.message : String(error)}. Using the saved copy.`,
    );
    return { raw: copy, value: parse(copy) };
  }
}

const sharedSource = await sourceOrCopy("shared", fetchSharedRaw, saved?.shared, parseShared);
const shared = sharedSource.value;
if (Object.keys(shared.statModifiers).length < MIN_MODIFIERS) {
  console.error(
    `Only ${Object.keys(shared.statModifiers).length} modifiers (expected ${MIN_MODIFIERS}+). Nothing written.`,
  );
  process.exit(1);
}

const listSource = await sourceOrCopy(
  "champion list",
  fetchChampionListRaw,
  saved?.list,
  parseChampionList,
);
const list = listSource.value;
const catalog = db ? await loadCatalog(db) : [];
if (db && catalog.length === 0) {
  console.error("The champion catalog is empty: run import:champions first.");
  process.exit(1);
}
const { matched, unmatched } = matchChampions(list, catalog, PRESTIGE_ALIASES);
console.warn(
  `Source: ${list.length} champions. Matched ${matched.length}, left out ${unmatched.length}.`,
);
if (unmatched.length > 0) {
  console.warn(`  Not in the catalog: ${unmatched.map((entry) => entry.name).join(", ")}`);
}
if (db && matched.length < MIN_MATCHED) {
  console.error(
    `Only ${matched.length} champions matched (expected ${MIN_MATCHED}+). Nothing written.`,
  );
  process.exit(1);
}

// A dry run never touches the prestige tables, so it works before the migration is applied.
// A file is skipped only when the database and the saved copy both hold the same version.
const dbEtags = db && !dryRun ? await loadEtags(db) : null;
const targets = db ? matched : list.map((entry) => ({ championId: 0, sourceId: entry.id }));
const fresh: {
  championId: number;
  sourceId: string;
  etag: string | null;
  data: PrestigeChampion;
  raw: unknown;
}[] = [];
let unchanged = 0;
let failed = 0;
for (const target of targets) {
  const copy = saved?.champions[target.sourceId];
  const known = dbEtags?.get(target.sourceId);
  const etag = copy && (dbEtags === null || copy.etag === known) ? copy.etag : null;
  try {
    const result = await fetchChampionRaw(target.sourceId, etag);
    if (result.raw !== null) {
      fresh.push({
        ...target,
        etag: result.etag,
        data: parseChampion(result.raw),
        raw: result.raw,
      });
    } else unchanged += 1;
  } catch (error) {
    failed += 1;
    const message = error instanceof Error ? error.message : String(error);
    if (copy) {
      console.warn(`  ${target.sourceId}: ${message}. Using the saved copy.`);
      fresh.push({ ...target, etag: copy.etag, data: parseChampion(copy.raw), raw: copy.raw });
    } else console.warn(`  ${target.sourceId}: ${message}`);
  }
  await sleep(REQUEST_DELAY_MS);
}
console.warn(`Downloaded ${fresh.length}, unchanged ${unchanged}, failed ${failed}.`);

const bad = fresh.filter((entry) => !looksRight(shared, entry.data));
if (bad.length > fresh.length * MAX_BAD_SHARE) {
  console.error(
    `${bad.length} of ${fresh.length} champions fail the sanity checks. Nothing written.`,
  );
  process.exit(1);
}
for (const entry of bad) console.warn(`  skipped ${entry.sourceId}: fails the sanity checks`);

// Keep what the server served, apart from what failed the checks. Written on a dry run too.
const rejected = new Set(bad.map((entry) => entry.sourceId));
const kept = { ...saved?.champions };
for (const entry of fresh) {
  if (!rejected.has(entry.sourceId)) kept[entry.sourceId] = { etag: entry.etag, raw: entry.raw };
}
if (
  await writePrestigeSnapshot(store, {
    list: listSource.raw,
    shared: sharedSource.raw,
    champions: kept,
  })
) {
  console.warn("Saved a copy of the source.");
}

if (dryRun || !db) {
  console.warn("Dry run: nothing written.");
  process.exit(0);
}

await saveShared(db, shared);
const bounced = new Set(bad.map((entry) => entry.sourceId));
for (const entry of fresh) {
  if (bounced.has(entry.sourceId)) continue;
  await saveChampion(
    db,
    entry.championId,
    entry.sourceId,
    entry.etag,
    entry.data,
    maxPrestige(shared, entry.data),
  );
}
console.warn(`Saved ${fresh.length - bad.length} champions into ${new URL(url ?? "").host}.`);

/**
 * Prestige must grow with signature and rank. A champion that breaks this means the file or the
 * calculation is not what we expect.
 */
function looksRight(sharedData: PrestigeShared, champion: PrestigeChampion): boolean {
  for (const [rarity, ranks] of Object.entries(champion.ranks)) {
    const key = rarity as keyof typeof champion.ranks;
    let previous = 0;
    for (const rank of Object.keys(ranks ?? {})
      .map(Number)
      .sort((a, b) => a - b)) {
      const low = calculatePrestige(sharedData, champion, {
        rarity: key,
        rank,
        signature: 0,
        ascension: 0,
      });
      const high = calculatePrestige(sharedData, champion, {
        rarity: key,
        rank,
        signature: 200,
        ascension: 0,
      });
      if (low === null || high === null || low <= 0 || high < low || low <= previous) return false;
      previous = low;
    }
  }
  return true;
}
