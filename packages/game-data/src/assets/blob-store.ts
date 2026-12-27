import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { get, list } from "@vercel/blob";

import type { SnapshotStore } from "../snapshot/store";

/** Where the hash of each saved copy, as the store has it, is remembered between steps. */
export const baselineFile = fileURLToPath(
  new URL("../../../../.data/assets/snapshot-hashes.json", import.meta.url),
);

/** A listing reused for this long is trusted (one weekly job is far shorter). */
const listingMaxAge = 30 * 60 * 1000;

interface Listing {
  prefix: string;
  at: number;
  blobs: Record<string, number>;
}

/** The minimal part of the Blob client the listing needs (a fake in tests). */
export type ListBlobs = (options: { prefix?: string; cursor?: string; limit: number }) => Promise<{
  blobs: { pathname: string; size: number }[];
  hasMore: boolean;
  cursor?: string;
}>;

export interface ListOptions {
  /** Only the pathnames that start with this (one cheap call instead of the whole store). */
  prefix?: string;
  /**
   * A file to remember the listing in. Later steps of the same job that ask for the same prefix,
   * or a narrower one, read it instead of listing again. Every real listing is an Advanced Operation.
   */
  cacheFile?: string | undefined;
  now?: number;
  list?: ListBlobs;
}

/** Pathnames in the Blob store with their size (needs BLOB_READ_WRITE_TOKEN in the environment). */
export async function remoteBlobs(options: ListOptions = {}): Promise<Map<string, number>> {
  const prefix = options.prefix ?? "";
  const now = options.now ?? Date.now();
  const cached = options.cacheFile ? await readListing(options.cacheFile) : null;
  if (cached && now - cached.at < listingMaxAge && prefix.startsWith(cached.prefix)) {
    return new Map(Object.entries(cached.blobs).filter(([path]) => path.startsWith(prefix)));
  }
  const listBlobs: ListBlobs = options.list ?? ((page) => list(page));
  const blobs = new Map<string, number>();
  let cursor: string | undefined;
  do {
    const page = await listBlobs({
      limit: 1000,
      ...(prefix ? { prefix } : {}),
      ...(cursor ? { cursor } : {}),
    });
    for (const blob of page.blobs) blobs.set(blob.pathname, blob.size);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  if (options.cacheFile) {
    const listing: Listing = { prefix, at: now, blobs: Object.fromEntries(blobs) };
    await mkdir(dirname(options.cacheFile), { recursive: true });
    await writeFile(options.cacheFile, JSON.stringify(listing));
  }
  return blobs;
}

async function readListing(file: string): Promise<Listing | null> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as Listing;
  } catch {
    return null;
  }
}

/** Every pathname already in the Blob store. */
export async function remotePaths(options: ListOptions = {}): Promise<Set<string>> {
  return new Set((await remoteBlobs(options)).keys());
}

/** Set by the weekly job so its steps share one listing of the store. */
export function listingCacheFile(): string | undefined {
  return process.env.BLOB_LISTING_CACHE || undefined;
}

export function hashOf(text: string | Uint8Array): string {
  return createHash("sha256").update(text).digest("hex");
}

export async function readBaseline(file = baselineFile): Promise<Record<string, string>> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as Record<string, string>;
  } catch {
    return {};
  }
}

export async function recordBaseline(
  entries: Record<string, string>,
  file = baselineFile,
): Promise<void> {
  if (Object.keys(entries).length === 0) return;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify({ ...(await readBaseline(file)), ...entries }));
}

/**
 * Brings the saved source copies back from the private store into the local folder, for those
 * that are missing here (a fresh clone, or the weekly job). Quietly does nothing without a token.
 * What it restores is remembered as what the store has, so the upload can tell what changed.
 */
export async function restoreSnapshots(store: SnapshotStore): Promise<number> {
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) return 0;
  let restored = 0;
  try {
    const remote = [
      ...(await remotePaths({ prefix: "snapshots/", cacheFile: listingCacheFile() })),
    ];
    const hashes: Record<string, string> = {};
    for (const path of remote) {
      const name = path.slice("snapshots/".length);
      if ((await store.read(name)) !== null) continue;
      const result = await get(path, { access: "private" });
      if (result?.statusCode !== 200) continue;
      const text = await new Response(result.stream).text();
      await store.write(name, text);
      hashes[path] = hashOf(text);
      restored++;
    }
    await recordBaseline(hashes);
  } catch (error) {
    console.warn(
      `Could not restore saved copies: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return restored;
}
