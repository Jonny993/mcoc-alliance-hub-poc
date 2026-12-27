/**
 * Saves a private, full-size copy of the original art the app shows: champion portraits and the
 * six class icons and the war "global" marker. Portraits come from the MCOC Wiki, with mcoc.gg as a fallback; class icons come
 * from mcoc.gg. The files are Kabam's art: they go to a
 * git-ignored folder on this machine and must never be committed or redistributed.
 *
 * Usage: pnpm --filter @mcoc/game-data assets:backup [--force] [--skip-in-blob] [--refresh=<slug>[,<slug>]]
 * `--skip-in-blob` (needs BLOB_READ_WRITE_TOKEN) does not download what the Blob store already
 * has, so a clean machine such as the weekly refresh job only fetches new art.
 * `--refresh=<slug>` downloads again the wiki portrait of those champions, even when a copy is
 * already saved or stored. A portrait whose wiki source changed since the last run is refreshed
 * the same way; champions with no recorded source are listed, never silently accepted.
 * Relic art and the effect icons (abilities, immunities, stat focus, stat rows) come from mcoc.gg too (`relics/<image>.<ext>`, `gg-icons/<icon>.svg`), only what the Blob store lacks.
 * Output: <repo>/.data/assets/champions/<slug>.<ext>, <repo>/.data/assets/relics/<image>.<ext>, <repo>/.data/assets/classes/<class>.<ext>,
 *         <repo>/.data/assets/icons/<name>.<ext>
 *         and manifest.json in each folder (name, file, source URL).
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { listingCacheFile, remotePaths } from "../src/assets/blob-store";
import {
  type RecordedSource,
  staleChampions,
  unrecordedChampions,
} from "../src/assets/source-check";
import { STAT_ICONS } from "../src/gg/parse";
import { fetchChampionPages } from "../src/wiki/api";
import { selectChampions } from "../src/wiki/champions";
import { USER_AGENT, WIKI_ORIGIN } from "../src/wiki/source";

const MCOC_GG = "https://mcoc.gg";
const root = fileURLToPath(new URL("../../../.data/assets/", import.meta.url));
const force = process.argv.includes("--force");
const skipInBlob = process.argv.includes("--skip-in-blob");
const refresh = new Set(
  (process.argv.find((arg) => arg.startsWith("--refresh="))?.slice("--refresh=".length) ?? "")
    .split(",")
    .filter(Boolean),
);
// A failed listing stops the run: guessing would download the whole catalog again.
const inBlob: ReadonlySet<string> = skipInBlob
  ? await remotePaths({ cacheFile: listingCacheFile() })
  : new Set();
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface WikiFileInfo {
  query?: { pages?: Record<string, { imageinfo?: { url: string }[] }> };
}

interface Entry {
  name: string;
  file: string | null;
  source: string | null;
}

/** The same wiki image scaled by the CDN: a second way to ask for it when the original is refused. */
function scaled(url: string): string {
  return url.replace(
    /\/revision\/latest(?:\/[^?]*)?(\?|$)/,
    "/revision/latest/scale-to-width-down/2000$1",
  );
}

async function download(url: string): Promise<Response | null> {
  return fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Referer: url.startsWith(MCOC_GG) ? `${MCOC_GG}/` : `${WIKI_ORIGIN}/`,
      Accept: "image/*,*/*;q=0.8",
    },
  }).catch((error: unknown) => {
    console.warn(`  ${error instanceof Error ? error.message : String(error)}`);
    return null;
  });
}

/** Downloads `url` to `dir/<base>.<ext>` unless it is already there. Returns the file name. */
async function save(
  dir: string,
  base: string,
  url: string,
  redo = false,
): Promise<{ file: string; saved: boolean } | null> {
  const ext = /\.(png|jpe?g|webp|gif|svg)/i.exec(url)?.[1]?.toLowerCase() ?? "png";
  const file = `${base}.${ext}`;
  if (!force && !redo && existsSync(dir + file)) return { file, saved: false };
  let response = await download(url);
  if (response && !response.ok) {
    const retry = await download(scaled(url));
    if (retry?.ok) response = retry;
  }
  if (!response?.ok) {
    console.warn(`  ${base}: ${response ? response.status : "no answer"}, skipped (${url})`);
    return null;
  }
  await writeFile(dir + file, new Uint8Array(await response.arrayBuffer()));
  await pause(100);
  return { file, saved: true };
}

/** Letters and digits only, lowercase, accents removed: "Falcon (Joaquín Torres)". */
const key = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** Wiki names that mcoc.gg lists under another name: wiki key -> mcoc.gg key. */
const mcocAliases: Record<string, string> = {
  gon: key("Aegon"), // "Ægon": the Æ has no plain-letter form
  [key("Cassandra Nova")]: key("Cassandra"),
  [key("Kang the Conqueror")]: key("Kang"),
  [key("Hobgoblin (Phil Urich)")]: key("Hobgoblin"),
  [key("Maestro (Cosmic)")]: key("Maestro"),
  [key("Spider-Woman (Jessica Drew)")]: key("Spider-Woman"),
};

/** mcoc.gg's own list gives each champion's portrait file name, which is not always the name. */
async function mcocPortraitNames(): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  try {
    const response = await download(`${MCOC_GG}/json/champions.json`);
    if (!response?.ok) throw new Error(response ? `${response.status}` : "no answer");
    const json = (await response.json()) as { data: { name: string; image: string }[] };
    for (const item of json.data) names.set(key(item.name), item.image);
  } catch (error) {
    console.warn(`  mcoc.gg champion list not available: ${String(error)}`);
  }
  return names;
}

/** Source of each portrait recorded by the previous run (`manifest.json`), or none. */
async function recordedSources(): Promise<RecordedSource[]> {
  try {
    const list = JSON.parse(await readFile(`${root}champions/manifest.json`, "utf8")) as Entry[];
    return list.map((entry) => ({ name: entry.name, source: entry.source }));
  } catch {
    return [];
  }
}

// Champion portraits, original size.
const championsDir = `${root}champions/`;
await mkdir(championsDir, { recursive: true });
const { champions } = selectChampions(await fetchChampionPages(fetch, { original: true }));
const mcocNames = await mcocPortraitNames();
const recorded = await recordedSources();
if (recorded.length === 0) {
  console.warn(
    "No previous manifest: portrait sources are recorded from now on, nothing compared.",
  );
} else {
  const unrecorded = unrecordedChampions(champions, recorded);
  if (unrecorded.length > 0) {
    console.warn(
      `Not compared (no recorded source, left as they are): ${unrecorded.join(", ")}. Check them.`,
    );
  }
}
const stale = new Set(staleChampions(champions, recorded));
for (const slug of stale) console.warn(`  ${slug}: wiki portrait changed, downloading again.`);
const championManifest: Entry[] = [];
let downloaded = 0;
let kept = 0;
for (const champion of champions) {
  const redo = refresh.has(champion.slug) || stale.has(champion.slug);
  if (!redo && inBlob.has(`champions/${champion.slug}.webp`)) {
    championManifest.push({ name: champion.name, file: null, source: champion.imageUrl ?? null });
    kept++;
    continue;
  }
  let result = champion.imageUrl
    ? await save(championsDir, champion.slug, champion.imageUrl, redo)
    : null;
  let source = champion.imageUrl;
  if (!result) {
    // mcoc.gg's own file name for the champion, else the name with only letters and digits.
    const wikiKey = key(champion.name);
    const image = mcocNames.get(wikiKey) ?? mcocNames.get(mcocAliases[wikiKey] ?? "") ?? wikiKey;
    const fallback = `${MCOC_GG}/images/portraits/${image}.webp`;
    result = await save(championsDir, champion.slug, fallback, redo);
    if (result) source = fallback;
  }
  championManifest.push({
    name: champion.name,
    file: result?.file ?? null,
    source,
  });
  if (result?.saved) downloaded++;
  else if (result) kept++;
}
await writeFile(`${championsDir}manifest.json`, `${JSON.stringify(championManifest, null, 2)}\n`);
console.warn(
  `Portraits in ${championsDir}: ${downloaded} downloaded, ${kept} already there, ${champions.length} champions.`,
);
if (stale.size > 0 || refresh.size > 0) {
  const slugs = [...new Set([...stale, ...refresh])].sort();
  console.warn(
    `Refreshed: ${slugs.join(", ")}. Upload them with: assets:upload --only=${slugs.map((slug) => `champions/${slug}.webp`).join(",")} --force`,
  );
}

// Two champions with the same bytes usually means a stale or wrong file: warn, do not fail.
// Shared art between real variants (e.g. Magneto and Pre-Buff Magneto) is expected.
const byHash = new Map<string, string[]>();
for (const entry of championManifest) {
  if (!entry.file) continue;
  const hash = createHash("sha256")
    .update(await readFile(`${championsDir}${entry.file}`))
    .digest("hex");
  byHash.set(hash, [...(byHash.get(hash) ?? []), entry.name]);
}
for (const names of byHash.values()) {
  if (names.length > 1) {
    console.warn(`Warning: identical portraits for ${names.join(" and ")}. Check the files.`);
  }
}

// Class icons: the colour SVGs mcoc.gg shows next to each champion.
const classesDir = `${root}classes/`;
await mkdir(classesDir, { recursive: true });
const classManifest: Entry[] = [];
for (const name of ["Cosmic", "Tech", "Mutant", "Skill", "Science", "Mystic"]) {
  const url = `${MCOC_GG}/images/icons/${name.toLowerCase()}-color.svg`;
  if (inBlob.has(`classes/${name.toLowerCase()}.svg`)) continue;
  const result = await save(classesDir, name.toLowerCase(), url);
  classManifest.push({ name, file: result?.file ?? null, source: result ? url : null });
  console.warn(`  ${name}: ${result ? result.file : "not downloaded"}`);
}
await writeFile(`${classesDir}manifest.json`, `${JSON.stringify(classManifest, null, 2)}\n`);
console.warn(`Class icons in ${classesDir}.`);

// Other game icons, from the wiki's file pages: the "global" marker of a war node or defender.
const iconsDir = `${root}icons/`;
await mkdir(iconsDir, { recursive: true });
const iconManifest: Entry[] = [];
for (const [name, wikiFile] of [["global", "File:Global_node.png"]] as const) {
  // An icon you put there yourself (the in-game one) is never replaced by the wiki's.
  if (inBlob.has(`icons/${name}.webp`)) continue;
  const own = ["png", "webp", "jpg", "jpeg", "svg"].find((ext) =>
    existsSync(`${iconsDir}${name}.${ext}`),
  );
  if (own && !force) {
    iconManifest.push({ name, file: `${name}.${own}`, source: null });
    console.warn(
      `  ${name}: keeping ${name}.${own} (delete it or pass --force to fetch the wiki's)`,
    );
    continue;
  }
  const info = await fetch(
    `${WIKI_ORIGIN}/api.php?action=query&titles=${encodeURIComponent(wikiFile)}&prop=imageinfo&iiprop=url&format=json`,
    { headers: { "User-Agent": USER_AGENT } },
  )
    .then((response) => response.json() as Promise<WikiFileInfo>)
    .catch(() => undefined);
  const url = Object.values(info?.query?.pages ?? {})[0]?.imageinfo?.[0]?.url;
  const result = url ? await save(iconsDir, name, url) : null;
  iconManifest.push({ name, file: result?.file ?? null, source: result ? url! : null });
  console.warn(`  ${name}: ${result ? result.file : "not downloaded"}`);
  await pause(300);
}
await writeFile(`${iconsDir}manifest.json`, `${JSON.stringify(iconManifest, null, 2)}\n`);
console.warn(`Icons in ${iconsDir}.`);

// Relic art, from the same mcoc.gg list the relics are imported from (file name = `image`).
const relicsDir = `${root}relics/`;
await mkdir(relicsDir, { recursive: true });
const relicManifest: Entry[] = [];
try {
  const response = await download(`${MCOC_GG}/json/relics.json`);
  if (!response?.ok) throw new Error(response ? `${response.status}` : "no answer");
  const list = (await response.json()) as { data: { name: string; image?: string }[] };
  const images = [...new Set(list.data.flatMap((item) => (item.image ? [item.image] : [])))];
  for (const image of images) {
    if (inBlob.has(`relics/${image}.webp`)) continue;
    const url = `${MCOC_GG}/images/relics/${image}.webp`;
    const result = await save(relicsDir, image, url);
    relicManifest.push({ name: image, file: result?.file ?? null, source: result ? url : null });
  }
} catch (error) {
  console.warn(`  mcoc.gg relic list not available: ${String(error)}`);
}
await writeFile(`${relicsDir}manifest.json`, `${JSON.stringify(relicManifest, null, 2)}\n`);
console.warn(`Relic art in ${relicsDir}: ${relicManifest.filter((e) => e.file).length} files.`);

// Icons of abilities, immunities, stat focus, the stat rows and the relic striker: white SVGs named in the same
// mcoc.gg lists the effects are imported from.
const iconNames = new Set<string>([...Object.values(STAT_ICONS), "striker"]);
for (const file of ["abilities", "immunities", "focus", "relics_abilities", "relics_attributes"]) {
  // The relic lists name the icon `icon`, the others `class`.
  const key = file.startsWith("relics_") ? "icon" : "class";
  try {
    const response = await download(`${MCOC_GG}/json/${file}.json`);
    if (!response?.ok) throw new Error(response ? `${response.status}` : "no answer");
    const list = (await response.json()) as { data: Record<string, unknown>[] };
    for (const item of list.data) {
      const name = item[key];
      if (typeof name === "string" && name) iconNames.add(name);
    }
  } catch (error) {
    console.warn(`  mcoc.gg ${file} list not available: ${String(error)}`);
  }
}
const ggIconsDir = `${root}gg-icons/`;
await mkdir(ggIconsDir, { recursive: true });
let ggIcons = 0;
for (const icon of iconNames) {
  if (inBlob.has(`gg-icons/${icon}.svg`)) continue;
  if (await save(ggIconsDir, icon, `${MCOC_GG}/images/icons/${icon}.svg`)) ggIcons++;
}
console.warn(`Effect icons in ${ggIconsDir}: ${ggIcons} files.`);
