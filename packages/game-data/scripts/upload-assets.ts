/**
 * Uploads the optimized art (`.data/assets/optimized`, see assets:optimize) to the Vercel Blob
 * store, so the deployed app can serve it. Files already in the store are skipped.
 *
 * Usage: pnpm --filter @mcoc/game-data assets:upload [--access=private|public] [--force] [--dry-run]
 *
 * Needs BLOB_READ_WRITE_TOKEN (the store's read-write token) in the root .env, or in the
 * environment. Use the same access as the store was created with: a private store needs
 * `--access=private` (the default), a public store needs `--access=public`.
 * The art is Kabam's: never commit these files, and never print the token.
 */
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { list, put, type PutBlobResult } from "@vercel/blob";

import { assetContentType, assetFolders, pendingUploads } from "../src/assets/upload-plan";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

const args = process.argv.slice(2);
const force = args.includes("--force");
const dryRun = args.includes("--dry-run");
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

/** Every pathname already in the store. */
async function remotePaths(): Promise<Set<string>> {
  const paths = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await list(cursor ? { cursor, limit: 1000 } : { limit: 1000 });
    for (const blob of page.blobs) paths.add(blob.pathname);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return paths;
}

const local = await localFiles();
if (local.length === 0) {
  console.error(
    `Nothing to upload: ${root} has no champions or classes. Run assets:optimize first.`,
  );
  process.exit(1);
}

const pending = pendingUploads(local, await remotePaths(), force);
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
      allowOverwrite: force,
      cacheControlMaxAge: 60 * 60 * 24 * 30,
    });
    uploaded++;
    console.warn(`  ${pathname} -> ${result.pathname}`);
  } catch (error) {
    failed++;
    console.warn(`  ${pathname}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
console.warn(`Uploaded ${uploaded}, failed ${failed}.`);
if (failed > 0) process.exit(1);
