/**
 * Shrinks the private backup (`.data/assets/`, see assets:backup) into small files the app can
 * serve: champion portraits become 320px-wide WebP, class icons stay SVG. The result goes to the
 * git-ignored `.data/assets/optimized/`, with the same slugs the database uses.
 *
 * Usage: pnpm --filter @mcoc/game-data assets:optimize [--force]
 * Output: <repo>/.data/assets/optimized/champions/<slug>.webp
 *         <repo>/.data/assets/optimized/classes/<class>.svg
 *         <repo>/.data/assets/optimized/icons/<name>.webp
 *         <repo>/.data/assets/optimized/relics/<image>.webp
 */
import { existsSync, statSync } from "node:fs";
import { copyFile, mkdir, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const root = fileURLToPath(new URL("../../../.data/assets/", import.meta.url));
const out = `${root}optimized/`;
const force = process.argv.includes("--force");
const WIDTH = 320;

async function list(dir: string): Promise<string[]> {
  try {
    return await readdir(dir);
  } catch {
    return [];
  }
}

await mkdir(`${out}champions`, { recursive: true });
await mkdir(`${out}classes`, { recursive: true });
await mkdir(`${out}icons`, { recursive: true });
await mkdir(`${out}relics`, { recursive: true });

let converted = 0;
let kept = 0;
let failed = 0;
for (const file of await list(`${root}champions/`)) {
  if (file === "manifest.json") continue;
  const slug = file.replace(/\.[^.]+$/, "");
  const target = `${out}champions/${slug}.webp`;
  // Redo a portrait when its backup is newer than the optimized copy (a refreshed portrait).
  const newer =
    existsSync(target) && statSync(`${root}champions/${file}`).mtimeMs > statSync(target).mtimeMs;
  if (!force && !newer && existsSync(target)) {
    kept++;
    continue;
  }
  try {
    await sharp(`${root}champions/${file}`)
      .resize({ width: WIDTH, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(target);
    converted++;
  } catch (error) {
    failed++;
    console.warn(`  ${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
console.warn(`Portraits: ${converted} converted, ${kept} already there, ${failed} failed.`);

let icons = 0;
for (const file of await list(`${root}classes/`)) {
  if (!file.endsWith(".svg")) continue;
  await copyFile(`${root}classes/${file}`, `${out}classes/${file}`);
  icons++;
}
console.warn(`Class icons: ${icons} copied. Output in ${out}`);

let otherIcons = 0;
for (const file of await list(`${root}icons/`)) {
  if (file === "manifest.json") continue;
  const name = file.replace(/\.[^.]+$/, "");
  const target = `${out}icons/${name}.webp`;
  if (!force && existsSync(target)) continue;
  try {
    await sharp(`${root}icons/${file}`)
      .resize({ width: 128, withoutEnlargement: true })
      .webp({ quality: 90 })
      .toFile(target);
    otherIcons++;
  } catch (error) {
    console.warn(`  ${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
console.warn(`Icons: ${otherIcons} converted.`);

let relicArt = 0;
for (const file of await list(`${root}relics/`)) {
  if (file === "manifest.json") continue;
  const name = file.replace(/\.[^.]+$/, "");
  const target = `${out}relics/${name}.webp`;
  if (!force && existsSync(target)) continue;
  try {
    await sharp(`${root}relics/${file}`)
      .resize({ width: 256, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(target);
    relicArt++;
  } catch (error) {
    console.warn(`  ${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
console.warn(`Relic art: ${relicArt} converted.`);

let effectIcons = 0;
await mkdir(`${out}gg-icons`, { recursive: true });
for (const file of await list(`${root}gg-icons/`)) {
  if (!file.endsWith(".svg")) continue;
  await copyFile(`${root}gg-icons/${file}`, `${out}gg-icons/${file}`);
  effectIcons++;
}
console.warn(`Effect icons: ${effectIcons} copied.`);
