import { get, list } from "@vercel/blob";

import type { SnapshotStore } from "../snapshot/store";

/** Every pathname already in the Blob store (needs BLOB_READ_WRITE_TOKEN in the environment). */
export async function remotePaths(): Promise<Set<string>> {
  const paths = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await list(cursor ? { cursor, limit: 1000 } : { limit: 1000 });
    for (const blob of page.blobs) paths.add(blob.pathname);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return paths;
}

/**
 * Brings the saved source copies back from the private store into the local folder, for those
 * that are missing here (a fresh clone, or the weekly job). Quietly does nothing without a token.
 */
export async function restoreSnapshots(store: SnapshotStore): Promise<number> {
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) return 0;
  let restored = 0;
  try {
    const remote = [...(await remotePaths())].filter((path) => path.startsWith("snapshots/"));
    for (const path of remote) {
      const name = path.slice("snapshots/".length);
      if ((await store.read(name)) !== null) continue;
      const result = await get(path, { access: "private" });
      if (result?.statusCode !== 200) continue;
      await store.write(name, await new Response(result.stream).text());
      restored++;
    }
  } catch (error) {
    console.warn(
      `Could not restore saved copies: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return restored;
}
