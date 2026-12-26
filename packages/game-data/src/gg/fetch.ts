import { USER_AGENT } from "../wiki/source";
import { GG_FILES, GG_ORIGIN, ggFileUrl, type GgFileName } from "./source";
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

/** The kit text of each champion (`json/champions/<image>.json`), by image name. */
export async function fetchKits(images: readonly string[]): Promise<Record<string, unknown>> {
  const kits: Record<string, unknown> = {};
  let next = 0;
  async function worker(): Promise<void> {
    for (let index = next++; index < images.length; index = next++) {
      const image = images[index] as string;
      const response = await fetch(
        `${GG_ORIGIN}/json/champions/${encodeURIComponent(image)}.json`,
        {
          headers: { "User-Agent": USER_AGENT },
        },
      );
      if (response.status === 404) continue;
      if (!response.ok) throw new Error(`kit of ${image} answered ${response.status}`);
      kits[image] = (await response.json()) as unknown;
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return kits;
}

/**
 * The "how to play" page of each champion, by image name. Only some champions have one: a 404
 * is normal, any other failure stops the import. A few requests at a time.
 */
export async function fetchHowToPlay(images: readonly string[]): Promise<Record<string, string>> {
  const pages: Record<string, string> = {};
  let next = 0;
  async function worker(): Promise<void> {
    for (let index = next++; index < images.length; index = next++) {
      const image = images[index] as string;
      const response = await fetch(
        `${GG_ORIGIN}/html/howtoplay/${encodeURIComponent(image)}.html`,
        {
          headers: { "User-Agent": USER_AGENT },
        },
      );
      if (response.status === 404) continue;
      if (!response.ok) throw new Error(`how to play of ${image} answered ${response.status}`);
      pages[image] = await response.text();
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return pages;
}
