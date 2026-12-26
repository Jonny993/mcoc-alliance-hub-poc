import { USER_AGENT } from "../wiki/source";
import { GG_FILES, GG_ORIGIN, ggFileUrl, type GgFileName } from "./source";
import type { GgFiles } from "./parse";
import { createSnapshotStore, type SnapshotStore } from "../snapshot/store";

/** A JSON answer that parses and, where it has a `data` list, is not empty. */
export function isUsableJson(text: string): boolean {
  try {
    const value = JSON.parse(text) as { data?: unknown } | null;
    if (value === null || typeof value !== "object") return false;
    return !("data" in value) || (Array.isArray(value.data) && value.data.length > 0);
  } catch {
    return false;
  }
}

async function getText(url: string): Promise<string> {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

/**
 * Downloads the few static JSON files, once each. Every good answer is also saved (see
 * `snapshot/store.ts`); when the site fails, the last good copy is used instead.
 */
export async function fetchGgFiles(store: SnapshotStore = createSnapshotStore()): Promise<GgFiles> {
  const entries = await Promise.all(
    GG_FILES.map(async (name: GgFileName) => {
      const { text } = await store.fetch(
        `mcoc-gg-${name}.json`,
        () => getText(ggFileUrl(name)),
        isUsableJson,
      );
      return [name, JSON.parse(text) as unknown] as const;
    }),
  );
  return Object.fromEntries(entries) as GgFiles;
}

/** Pages, styles and scripts of the site, kept so the layout and colours can be rebuilt. */
export const GG_PAGE_FILES = [
  "css/global.css",
  "html/_champions.html",
  ...[
    "utils",
    "global",
    "header",
    "footer",
    "init",
    "foundation",
    "filters",
    "featured",
    "champions",
    "relics",
    "library",
    "compare",
    "rotation",
    "popten",
  ].map((name) => `js/_${name}.js`),
  "json/class.json",
  "json/relics_ranks.json",
] as const;

/**
 * Saves the site's stylesheet, page template and scripts (they hold the stat and focus colours,
 * the section order and the rules for tiles). Never stops the import: they are only for safekeeping.
 */
export async function saveGgPage(store: SnapshotStore = createSnapshotStore()): Promise<number> {
  let saved = 0;
  await Promise.all(
    GG_PAGE_FILES.map(async (path) => {
      try {
        await store.fetch(
          `mcoc-gg-page-${path.replaceAll("/", "__")}`,
          () => getText(`${GG_ORIGIN}/${path}`),
          path.endsWith(".json") ? isUsableJson : (text) => text.length > 200,
        );
        saved++;
      } catch (error) {
        console.warn(`Not saved: ${error instanceof Error ? error.message : String(error)}`);
      }
    }),
  );
  return saved;
}

/** The kit text of each champion (`json/champions/<image>.json`), by image name. */
async function downloadKits(images: readonly string[]): Promise<Record<string, unknown>> {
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
async function downloadHowToPlay(images: readonly string[]): Promise<Record<string, string>> {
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

const enough = (minimum: number) => (text: string) => {
  try {
    return Object.keys(JSON.parse(text) as Record<string, unknown>).length >= minimum;
  } catch {
    return false;
  }
};

/** The kit of every champion, saved whole; the saved copy stands in when the site fails. */
export async function fetchKits(
  images: readonly string[],
  store: SnapshotStore = createSnapshotStore(),
): Promise<Record<string, unknown>> {
  const { text } = await store.fetch(
    "mcoc-gg-kits.json",
    async () => JSON.stringify(await downloadKits(images)),
    enough(300),
  );
  return JSON.parse(text) as Record<string, unknown>;
}

/** The how-to-play pages, saved whole in the same way. */
export async function fetchHowToPlay(
  images: readonly string[],
  store: SnapshotStore = createSnapshotStore(),
): Promise<Record<string, string>> {
  const { text } = await store.fetch(
    "mcoc-gg-howtoplay.json",
    async () => JSON.stringify(await downloadHowToPlay(images)),
    enough(20),
  );
  return JSON.parse(text) as Record<string, string>;
}
