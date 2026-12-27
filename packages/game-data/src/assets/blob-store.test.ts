import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type ListBlobs, readBaseline, recordBaseline, remoteBlobs } from "./blob-store";

const blobs = [
  { pathname: "champions/a.webp", size: 1 },
  { pathname: "snapshots/x.json", size: 2 },
  { pathname: "snapshots/y.json", size: 3 },
];

/** A fake store: one call counts as one Advanced Operation. */
function fakeList() {
  const fn = vi.fn<ListBlobs>(async ({ prefix = "" }) => ({
    blobs: blobs.filter((blob) => blob.pathname.startsWith(prefix)),
    hasMore: false,
  }));
  return fn;
}

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "blob-store-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("remoteBlobs", () => {
  it("lists only the prefix it needs", async () => {
    const list = fakeList();
    const result = await remoteBlobs({ prefix: "snapshots/", list });
    expect([...result.keys()]).toEqual(["snapshots/x.json", "snapshots/y.json"]);
    expect(list).toHaveBeenCalledTimes(1);
    expect(list.mock.calls[0]?.[0].prefix).toBe("snapshots/");
  });

  it("follows pages until the end", async () => {
    const list = vi
      .fn<ListBlobs>()
      .mockResolvedValueOnce({ blobs: blobs.slice(0, 1), hasMore: true, cursor: "c" })
      .mockResolvedValueOnce({ blobs: blobs.slice(1), hasMore: false });
    expect((await remoteBlobs({ list })).size).toBe(3);
    expect(list).toHaveBeenCalledTimes(2);
  });

  it("reuses a listing of the same or a wider prefix, not a narrower one", async () => {
    const cacheFile = join(dir, "listing.json");
    const list = fakeList();
    await remoteBlobs({ cacheFile, list, now: 1000 });
    expect(list).toHaveBeenCalledTimes(1);
    const narrow = await remoteBlobs({ prefix: "snapshots/", cacheFile, list, now: 2000 });
    expect([...narrow.keys()]).toEqual(["snapshots/x.json", "snapshots/y.json"]);
    await remoteBlobs({ cacheFile, list, now: 3000 });
    expect(list).toHaveBeenCalledTimes(1);

    // A listing of snapshots/ only cannot answer for the whole store.
    const other = join(dir, "narrow.json");
    await remoteBlobs({ prefix: "snapshots/", cacheFile: other, list, now: 1000 });
    await remoteBlobs({ cacheFile: other, list, now: 2000 });
    expect(list).toHaveBeenCalledTimes(3);
  });

  it("lists again once the cached listing is old", async () => {
    const cacheFile = join(dir, "listing.json");
    const list = fakeList();
    await remoteBlobs({ cacheFile, list, now: 0 });
    await remoteBlobs({ cacheFile, list, now: 31 * 60 * 1000 });
    expect(list).toHaveBeenCalledTimes(2);
  });
});

describe("baseline", () => {
  it("keeps what was recorded and merges new entries", async () => {
    const file = join(dir, "hashes.json");
    expect(await readBaseline(file)).toEqual({});
    await recordBaseline({ "snapshots/a.json": "h1" }, file);
    await recordBaseline({ "snapshots/b.json": "h2" }, file);
    expect(await readBaseline(file)).toEqual({
      "snapshots/a.json": "h1",
      "snapshots/b.json": "h2",
    });
  });
});
