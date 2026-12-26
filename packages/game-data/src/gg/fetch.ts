import { USER_AGENT } from "../wiki/source";
import { GG_FILES, ggFileUrl, type GgFileName } from "./source";
import type { GgFiles } from "./parse";

/** Downloads the few static JSON files, once each; any failure stops the whole import. */
export async function fetchGgFiles(): Promise<GgFiles> {
  const entries = await Promise.all(
    GG_FILES.map(async (name: GgFileName) => {
      const response = await fetch(ggFileUrl(name), { headers: { "User-Agent": USER_AGENT } });
      if (!response.ok) throw new Error(`${ggFileUrl(name)} answered ${response.status}`);
      return [name, (await response.json()) as unknown] as const;
    }),
  );
  return Object.fromEntries(entries) as GgFiles;
}
