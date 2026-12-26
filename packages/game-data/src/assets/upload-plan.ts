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

/**
 * Local files that still need uploading. Files already in the store are skipped unless `force`
 * is set, so a second run only sends what is new.
 */
export function pendingUploads(
  localPaths: readonly string[],
  remotePaths: ReadonlySet<string>,
  force = false,
  only: readonly string[] = [],
): string[] {
  const wanted = only.length > 0 ? new Set(only) : null;
  return (
    assetPaths(localPaths)
      .filter((path) => wanted === null || wanted.has(path))
      // Saved source copies are only written when they changed, so they always go up again.
      .filter((path) => force || path.startsWith("snapshots/") || !remotePaths.has(path))
  );
}
