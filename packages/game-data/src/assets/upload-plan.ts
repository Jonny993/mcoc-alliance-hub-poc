/** Content types of the optimized art the app serves (see `assets:optimize`). */
const contentTypes: Record<string, string> = {
  webp: "image/webp",
  svg: "image/svg+xml",
};

/** Saved copies of the source (data, page, styles, scripts): only valid inside `snapshots/`. */
const snapshotTypes: Record<string, string> = {
  json: "application/json",
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
};

/** Folders uploaded to the Blob store, in the layout the app asks for. */
export const assetFolders = [
  "champions",
  "classes",
  "icons",
  "relics",
  "gg-icons",
  "tutorial",
  "snapshots",
] as const;

/** Content type for an optimized asset path, or `undefined` when the file is not an asset. */
export function assetContentType(pathname: string): string | undefined {
  const extension = pathname.split(".").pop()?.toLowerCase() ?? "";
  return (
    contentTypes[extension] ??
    (pathname.startsWith("snapshots/") ? snapshotTypes[extension] : undefined)
  );
}

/** Keeps only the asset paths of one folder, in a stable order. */
export function assetPaths(files: readonly string[]): string[] {
  return files
    .filter((file) => assetFolders.some((folder) => file.startsWith(`${folder}/`)))
    .filter((file) => assetContentType(file) !== undefined)
    .sort();
}

/** A saved source copy on this machine. */
export interface LocalSnapshot {
  path: string;
  size: number;
  hash: string;
}

/**
 * Saved source copies whose content differs from the store's. The baseline holds the hash of
 * what the store had (recorded when it was restored here, or after our last upload). Without a
 * baseline entry the sizes from the listing are compared, which costs nothing extra.
 */
export function changedSnapshots(
  files: readonly LocalSnapshot[],
  baseline: Readonly<Record<string, string>>,
  remoteSizes: ReadonlyMap<string, number>,
): Set<string> {
  const changed = new Set<string>();
  for (const file of files) {
    const known = baseline[file.path];
    if (known !== undefined ? known !== file.hash : remoteSizes.get(file.path) !== file.size) {
      changed.add(file.path);
    }
  }
  return changed;
}

/**
 * Local files that still need uploading. Files already in the store are skipped unless `force`
 * is set, so a second run only sends what is new. Saved source copies change in place, so they
 * are sent again only when `changed` (see `changedSnapshots`) lists them.
 */
export function pendingUploads(
  localPaths: readonly string[],
  remotePaths: ReadonlySet<string>,
  force = false,
  only: readonly string[] = [],
  changed: ReadonlySet<string> = new Set(),
): string[] {
  const wanted = only.length > 0 ? new Set(only) : null;
  return assetPaths(localPaths)
    .filter((path) => wanted === null || wanted.has(path))
    .filter((path) => force || !remotePaths.has(path) || changed.has(path));
}
