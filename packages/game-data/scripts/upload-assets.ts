/**
 * Uploads the optimized art (`.data/assets/optimized`, see assets:optimize) to the Vercel Blob
 * store, so the deployed app can serve it. Files already in the store are skipped.
 *
 * Usage: pnpm --filter @mcoc/game-data assets:upload [--access=private|public] [--force] [--dry-run] [--allow-empty] [--only=<path>[,<path>]]
 *
 * Needs BLOB_READ_WRITE_TOKEN (the store's read-write token) in the root .env, or in the
 * environment. Use the same access as the store was created with: a private store needs
 * `--access=private` (the default), a public store needs `--access=public`.
 * The art is Kabam's: never commit these files, and never print the token.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { put, type PutBlobResult } from "@vercel/blob";

import {
  hashOf,
  listingCacheFile,
  readBaseline,
  recordBaseline,
  remoteBlobs,
} from "../src/assets/blob-store";
import {
  assetContentType,
  assetFolders,
  changedSnapshots,
  pendingUploads,
} from "../src/assets/upload-plan";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

const args = process.argv.slice(2);
const force = args.includes("--force");
const dryRun = args.includes("--dry-run");
// The weekly refresh has nothing local when the store is already complete: that is not an error.
const allowEmpty = args.includes("--allow-empty");
const accessArg =
  args.find((arg) => arg.startsWith("--access="))?.slice("--access=".length) ?? "private";
if (accessArg !== "private" && accessArg !== "public") {
  console.error(`--access must be "private" or "public", got "${accessArg}".`);
  process.exit(1);
}
const access: "private" | "public" = accessArg;

const root = fileURLToPath(new URL("../../../.data/assets/optimized/", import.meta.url));

/** Every file under the asset folders, as `folder/name`. */
async function localFiles(): Promise<string[]> {
  const files: string[] = [];
  for (const folder of assetFolders) {
    for (const name of await readdir(`${root}${folder}`).catch(() => [] as string[])) {
      files.push(`${folder}/${name}`);
    }
  }
  return files;
}

const local = await localFiles();
if (local.length === 0 && allowEmpty) {
  console.warn("No new art to upload: the store is up to date.");
  process.exit(0);
}
if (local.length === 0) {
  console.error(
    `Nothing to upload: ${root} has no champions or classes. Run assets:optimize first.`,
  );
  process.exit(1);
}

// `--only=champions/captain-marvel.webp[,…]` sends just those files (use with --force to replace them).
const only = (args.find((arg) => arg.startsWith("--only="))?.slice("--only=".length) ?? "")
  .split(",")
  .filter(Boolean);
const remote = await remoteBlobs({ cacheFile: listingCacheFile() });
// Saved source copies change in place: only those whose content differs from the store's go up.
const snapshots = await Promise.all(
  local
    .filter((path) => path.startsWith("snapshots/"))
    .map(async (path) => ({
      path,
      size: (await stat(`${root}${path}`)).size,
      hash: hashOf(await readFile(`${root}${path}`)),
    })),
);
const hashes = new Map(snapshots.map((file) => [file.path, file.hash]));
const changed = changedSnapshots(snapshots, await readBaseline(), remote);
const pending = pendingUploads(local, new Set(remote.keys()), force, only, changed);
console.warn(`${local.length} local files, ${pending.length} to upload (access: ${access}).`);
if (dryRun) {
  for (const path of pending) console.warn(`  ${path}`);
  process.exit(0);
}

let uploaded = 0;
let failed = 0;
for (const pathname of pending) {
  try {
    const result: PutBlobResult = await put(pathname, await readFile(`${root}${pathname}`), {
      access,
      contentType: assetContentType(pathname) ?? "application/octet-stream",
      addRandomSuffix: false,
      allowOverwrite: force || pathname.startsWith("snapshots/"),
      cacheControlMaxAge: 60 * 60 * 24 * 30,
    });
    uploaded++;
    const hash = hashes.get(pathname);
    if (hash) await recordBaseline({ [pathname]: hash });
    console.warn(`  ${pathname} -> ${result.pathname}`);
  } catch (error) {
    failed++;
    console.warn(`  ${pathname}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
console.warn(`Uploaded ${uploaded}, failed ${failed}.`);
if (failed > 0) process.exit(1);
