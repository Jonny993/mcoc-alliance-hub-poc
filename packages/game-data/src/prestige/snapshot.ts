import type { SnapshotStore } from "../snapshot/store";

/** The saved copy of the prestige source: whatever the server last served, as it sent it. */
export const PRESTIGE_SNAPSHOT = "kabam-prestige.json";

export interface PrestigeSnapshot {
  list: unknown;
  shared: unknown;
  /** One entry per champion file, with the entity tag it came with. */
  champions: Record<string, { etag: string | null; raw: unknown }>;
}

function isSnapshot(value: unknown): value is PrestigeSnapshot {
  if (typeof value !== "object" || value === null) return false;
  const { list, shared, champions } = value as Partial<PrestigeSnapshot>;
  return (
    Array.isArray(list) &&
    typeof shared === "object" &&
    shared !== null &&
    typeof champions === "object" &&
    champions !== null
  );
}

/** The saved copy, or null when there is none or it is unreadable. */
export async function readPrestigeSnapshot(store: SnapshotStore): Promise<PrestigeSnapshot | null> {
  const text = await store.read(PRESTIGE_SNAPSHOT);
  if (text === null) return null;
  try {
    const value: unknown = JSON.parse(text);
    return isSnapshot(value) ? value : null;
  } catch {
    return null;
  }
}

export async function writePrestigeSnapshot(
  store: SnapshotStore,
  snapshot: PrestigeSnapshot,
): Promise<boolean> {
  return store.write(PRESTIGE_SNAPSHOT, JSON.stringify(snapshot));
}
