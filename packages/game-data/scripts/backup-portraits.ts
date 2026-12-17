/**
 * Saves a private copy of the champion portraits published by the MCOC Wiki, in case they
 * disappear from the source. The files are Kabam's art: they go to a git-ignored folder on
 * this machine and must never be committed or redistributed.
 *
 * Usage: pnpm --filter @mcoc/game-data portraits:backup [--force]
 * Output: <repo>/.data/portraits/<slug>.<ext> and manifest.json (name, slug, source URL).
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { USER_AGENT } from "../src/wiki/source";
import { fetchChampionPages } from "../src/wiki/api";
import { selectChampions } from "../src/wiki/champions";

const outDir = fileURLToPath(new URL("../../../.data/portraits/", import.meta.url));
const force = process.argv.includes("--force");

await mkdir(outDir, { recursive: true });
const { champions } = selectChampions(await fetchChampionPages());

const manifest: { slug: string; name: string; file: string | null; source: string | null }[] = [];
let saved = 0;
let kept = 0;
for (const champion of champions) {
  if (!champion.imageUrl) {
    manifest.push({ slug: champion.slug, name: champion.name, file: null, source: null });
    continue;
  }
  const ext = /\.(png|jpe?g|webp|gif)/i.exec(champion.imageUrl)?.[1]?.toLowerCase() ?? "png";
  const file = `${champion.slug}.${ext}`;
  manifest.push({ slug: champion.slug, name: champion.name, file, source: champion.imageUrl });
  if (!force && existsSync(outDir + file)) {
    kept++;
    continue;
  }
  const response = await fetch(champion.imageUrl, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) {
    console.warn(`  ${champion.name}: ${response.status}, skipped`);
    continue;
  }
  await writeFile(outDir + file, new Uint8Array(await response.arrayBuffer()));
  saved++;
  await new Promise((resolve) => setTimeout(resolve, 100));
}

await writeFile(outDir + "manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
console.warn(
  `Portraits in ${outDir}: ${saved} downloaded, ${kept} already there, ${champions.length} champions.`,
);
