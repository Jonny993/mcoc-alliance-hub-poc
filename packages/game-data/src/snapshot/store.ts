import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Where the saved copies of what we download live. It sits inside the asset folder the upload
 * script already sends to the private Blob store, and is git-ignored with the rest of `.data/`.
 */
export const snapshotRoot = fileURLToPath(
  new URL("../../../../.data/assets/optimized/snapshots/", import.meta.url),
);

/** Names are flat and safe: no folders, no dots at the start. */
const validName = /^[a-z0-9][a-z0-9._-]*$/i;

export interface SnapshotStore {
  /** The saved copy, or null when there is none. */
  read(name: string): Promise<string | null>;
  /** Saves a copy (replaced whole, never half written). True when the content changed. */
  write(name: string, text: string): Promise<boolean>;
  /**
   * Runs `load`; a good answer (`validate` says so) is saved and returned. When the source fails
   * or answers something unusable, the last good copy is returned instead, and a copy that
   * does not validate is never overwritten. Throws only when there is no good copy either.
   */
  fetch(
    name: string,
    load: () => Promise<string>,
    validate: (text: string) => boolean,
  ): Promise<{ text: string; saved: boolean }>;
}

export function createSnapshotStore(root: string = snapshotRoot): SnapshotStore {
  const base = resolve(root);
  function pathOf(name: string): string {
    if (!validName.test(name)) throw new Error(`"${name}" is not a valid snapshot name`);
    const path = resolve(base, name);
    if (!path.startsWith(base + sep)) throw new Error(`"${name}" is outside the snapshot folder`);
    return path;
  }
  async function read(name: string): Promise<string | null> {
    return readFile(pathOf(name), "utf8").catch(() => null);
  }
  async function write(name: string, text: string): Promise<boolean> {
    if ((await read(name)) === text) return false;
    const path = pathOf(name);
    await mkdir(dirname(path), { recursive: true });
    const temporary = `${path}.part`;
    await writeFile(temporary, text);
    await rename(temporary, path);
    return true;
  }
  return {
    read,
    write,
    async fetch(name, load, validate) {
      try {
        const text = await load();
        if (validate(text)) {
          await write(name, text);
          return { text, saved: true };
        }
        console.warn(`${name}: the source answered something unusable.`);
      } catch (error) {
        console.warn(`${name}: ${error instanceof Error ? error.message : String(error)}`);
      }
      const copy = await read(name);
      if (copy !== null && validate(copy)) {
        console.warn(`${name}: using the saved copy.`);
        return { text: copy, saved: false };
      }
      throw new Error(`${name}: the source failed and there is no good saved copy.`);
    },
  };
}
