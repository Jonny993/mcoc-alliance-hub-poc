/**
 * Saves a private, full-size copy of the original art the app shows: champion portraits and the
 * six class icons, as published by the MCOC Wiki. The files are Kabam's art: they go to a
 * git-ignored folder on this machine and must never be committed or redistributed.
 *
 * Usage: pnpm --filter @mcoc/game-data assets:backup [--force]
 * Output: <repo>/.data/assets/champions/<slug>.<ext>, <repo>/.data/assets/classes/<class>.<ext>
 *         and manifest.json in each folder (name, file, source URL).
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { fetchChampionPages, fetchOriginalImage } from "../src/wiki/api";
import { selectChampions } from "../src/wiki/champions";
import { USER_AGENT, WIKI_ORIGIN } from "../src/wiki/source";

const root = fileURLToPath(new URL("../../../.data/assets/", import.meta.url));
const force = process.argv.includes("--force");
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
    headers: { "User-Agent": USER_AGENT, Referer: `${WIKI_ORIGIN}/`, Accept: "image/*,*/*;q=0.8" },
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
): Promise<{ file: string; saved: boolean } | null> {
  const ext = /\.(png|jpe?g|webp|gif)/i.exec(url)?.[1]?.toLowerCase() ?? "png";
  const file = `${base}.${ext}`;
  if (!force && existsSync(dir + file)) return { file, saved: false };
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

// Champion portraits, original size.
const championsDir = `${root}champions/`;
await mkdir(championsDir, { recursive: true });
const { champions } = selectChampions(await fetchChampionPages(fetch, { original: true }));
const championManifest: Entry[] = [];
let downloaded = 0;
let kept = 0;
for (const champion of champions) {
  const result = champion.imageUrl
    ? await save(championsDir, champion.slug, champion.imageUrl)
    : null;
  championManifest.push({
    name: champion.name,
    file: result?.file ?? null,
    source: champion.imageUrl,
  });
  if (result?.saved) downloaded++;
  else if (result) kept++;
}
await writeFile(`${championsDir}manifest.json`, `${JSON.stringify(championManifest, null, 2)}\n`);
console.warn(
  `Portraits in ${championsDir}: ${downloaded} downloaded, ${kept} already there, ${champions.length} champions.`,
);

// Class icons: the wiki page of each class, its lead image or a file named like the class.
const classesDir = `${root}classes/`;
await mkdir(classesDir, { recursive: true });
const classManifest: Entry[] = [];
for (const name of ["Cosmic", "Tech", "Mutant", "Skill", "Science", "Mystic"]) {
  let found: { title: string; url: string } | null = null;
  try {
    found = await fetchOriginalImage(
      [name, `${name} Class`],
      new RegExp(`${name}.*(icon|class)|(icon|class).*${name}`, "i"),
    );
  } catch (error) {
    console.warn(`  ${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
  const result = found ? await save(classesDir, name.toLowerCase(), found.url) : null;
  classManifest.push({ name, file: result?.file ?? null, source: found?.url ?? null });
  console.warn(`  ${name}: ${result ? result.file : "no icon found on the wiki"}`);
}
await writeFile(`${classesDir}manifest.json`, `${JSON.stringify(classManifest, null, 2)}\n`);
console.warn(`Class icons in ${classesDir}.`);
