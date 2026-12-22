import { list } from "@vercel/blob";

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
