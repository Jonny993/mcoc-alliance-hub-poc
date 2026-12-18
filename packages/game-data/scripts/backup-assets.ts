/**
 * Saves a private, full-size copy of the original art the app shows: champion portraits and the
 * six class icons. Portraits come from the MCOC Wiki, with mcoc.gg as a fallback; class icons come
 * from mcoc.gg. The files are Kabam's art: they go to a
 * git-ignored folder on this machine and must never be committed or redistributed.
 *
 * Usage: pnpm --filter @mcoc/game-data assets:backup [--force]
 * Output: <repo>/.data/assets/champions/<slug>.<ext>, <repo>/.data/assets/classes/<class>.<ext>
 *         and manifest.json in each folder (name, file, source URL).
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { fetchChampionPages } from "../src/wiki/api";
import { selectChampions } from "../src/wiki/champions";
import { USER_AGENT, WIKI_ORIGIN } from "../src/wiki/source";

const MCOC_GG = "https://mcoc.gg";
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
): Promise<{ file: string; saved: boolean } | null> {
  const ext = /\.(png|jpe?g|webp|gif|svg)/i.exec(url)?.[1]?.toLowerCase() ?? "png";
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
  let result = champion.imageUrl
    ? await save(championsDir, champion.slug, champion.imageUrl)
    : null;
  let source = champion.imageUrl;
  if (!result) {
    // mcoc.gg names portraits after the champion with only letters and digits.
    const fallback = `${MCOC_GG}/images/portraits/${champion.name.toLowerCase().replace(/[^a-z0-9]/g, "")}.webp`;
    result = await save(championsDir, champion.slug, fallback);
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

// Class icons: the colour SVGs mcoc.gg shows next to each champion.
const classesDir = `${root}classes/`;
await mkdir(classesDir, { recursive: true });
const classManifest: Entry[] = [];
for (const name of ["Cosmic", "Tech", "Mutant", "Skill", "Science", "Mystic"]) {
  const url = `${MCOC_GG}/images/icons/${name.toLowerCase()}-color.svg`;
  const result = await save(classesDir, name.toLowerCase(), url);
  classManifest.push({ name, file: result?.file ?? null, source: result ? url : null });
  console.warn(`  ${name}: ${result ? result.file : "not downloaded"}`);
}
await writeFile(`${classesDir}manifest.json`, `${JSON.stringify(classManifest, null, 2)}\n`);
console.warn(`Class icons in ${classesDir}.`);
