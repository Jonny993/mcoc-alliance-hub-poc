/* eslint-disable no-console */
/**
 * Reads every screenshot that was ever a problem and compares the cards with those saved as right.
 *
 *   pnpm import:check                      compare
 *   pnpm import:check --accept             save what is read now as right, for every picture
 *   pnpm import:check --accept <file>...   the same, for some pictures only
 *
 * Pictures and expected results live in .data/import-cases/ (git-ignored): they are game art and
 * other players' rosters, so they never go into the repository.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { PortraitIndex, readScreenshot, type RgbaImage } from "../src/index";
import { createTesseractReader } from "../src/tesseract-reader";
import { compareCards, describe, type CardResult } from "../src/compare-cases";
import { loadImage } from "./load-image";

const data = fileURLToPath(new URL("../../../.data/", import.meta.url));
const casesDir = path.join(data, "import-cases");
const portraitsDir = path.join(data, "assets/optimized/champions");
const expectedFile = path.join(casesDir, "expected.json");
const isImage = (file: string) => /\.(png|jpe?g|webp)$/i.test(file);

/** Phones and chat apps shrink and brighten pictures: every case is also read that way. */
const VARIANTS = {
  original: null,
  smaller: { scale: 0.75, brightness: 1 },
  brighter: { scale: 1, brightness: 1.15 },
};

type Results = Record<keyof typeof VARIANTS, CardResult[]>;

const args = process.argv.slice(2).filter((a) => a !== "--");
const accept = args.includes("--accept");
const only = args.filter((a) => a !== "--accept").map((a) => path.basename(a));

const files = fs.existsSync(casesDir) ? fs.readdirSync(casesDir).filter(isImage).sort() : [];
if (files.length === 0) {
  console.error(`No pictures in ${casesDir}`);
  process.exit(1);
}
if (!fs.existsSync(portraitsDir)) {
  console.error(
    `No champion portraits in ${portraitsDir}. Run:\n` +
      "  pnpm --filter @mcoc/game-data assets:backup && pnpm --filter @mcoc/game-data assets:optimize",
  );
  process.exit(1);
}
const unknown = only.filter((file) => !files.includes(file));
if (unknown.length > 0) {
  console.error(`Not in ${casesDir}: ${unknown.join(", ")}`);
  process.exit(1);
}

const references = [];
for (const file of fs.readdirSync(portraitsDir).filter(isImage).sort()) {
  references.push({
    id: file.replace(/\.[^.]+$/, ""),
    image: await loadImage(path.join(portraitsDir, file)),
  });
}
const portraits = PortraitIndex.build(references);
const require = createRequire(import.meta.url);
const reader = await createTesseractReader({
  langPath: path.join(
    path.dirname(require.resolve("@tesseract.js-data/eng/package.json")),
    "4.0.0_best_int",
  ),
  cachePath: path.join(process.env.TMPDIR ?? "/tmp", "tesseract-cache"),
});

async function loadVariant(
  file: string,
  variant: (typeof VARIANTS)[keyof typeof VARIANTS],
): Promise<RgbaImage> {
  if (!variant) return loadImage(file);
  const { width = 0 } = await sharp(file).metadata();
  const changed = await sharp(file)
    .resize({ width: Math.round(width * variant.scale) })
    .modulate({ brightness: variant.brightness })
    .jpeg({ quality: 88 })
    .toBuffer();
  const { data: pixels, info } = await sharp(changed)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8Array(pixels) };
}

async function read(file: string): Promise<Results> {
  const results = {} as Results;
  for (const [key, variant] of Object.entries(VARIANTS)) {
    const image = await loadVariant(path.join(casesDir, file), variant);
    const cards = await readScreenshot(image, { reader, portraits });
    results[key as keyof Results] = cards.map((c) => ({
      champion: c.candidates[0]?.id ?? "?",
      stars: c.stars,
      rank: c.rank,
      signature: c.signature,
      ascension: c.ascension,
    }));
  }
  return results;
}

const expected: Record<string, Results> = fs.existsSync(expectedFile)
  ? (JSON.parse(fs.readFileSync(expectedFile, "utf8")) as Record<string, Results>)
  : {};
let broken = 0;
let improved = 0;
let unsaved = 0;
let cards = 0;

for (const file of only.length > 0 ? only : files) {
  const results = await read(file);
  cards += results.original.length;
  if (accept) {
    expected[file] = results;
    console.log(`saved   ${file}: ${results.original.length} cards`);
    continue;
  }
  const before = expected[file];
  if (!before) {
    unsaved++;
    console.log(`new     ${file}: ${results.original.length} cards, nothing saved yet`);
    // Listed so that they can be checked against the picture before accepting them.
    for (const [i, card] of results.original.entries())
      console.log(`  ${i + 1}. ${describe(card)}`);
    continue;
  }
  const lines: string[] = [];
  let worse = false;
  let better = false;
  for (const key of Object.keys(VARIANTS) as (keyof Results)[]) {
    const diff = compareCards(before[key], results[key]);
    worse ||= diff.worse.length > 0;
    better ||= diff.better.length > 0;
    lines.push(...diff.worse.map((line) => `  - [${key}] ${line}`));
    lines.push(...diff.better.map((line) => `  + [${key}] ${line}`));
  }
  if (worse) broken++;
  else if (better) improved++;
  if (lines.length > 0)
    console.log(`${worse ? "BROKEN " : "better "} ${file}\n${lines.join("\n")}`);
}
await reader.terminate();

const checked = only.length > 0 ? only.length : files.length;
if (accept) {
  fs.writeFileSync(expectedFile, JSON.stringify(expected, null, 2) + "\n");
  console.log(`\n${checked} pictures saved as right (${cards} cards)`);
} else {
  console.log(
    `\n${checked} pictures, ${cards} cards: ${broken} broken, ${improved} better, ${unsaved} new`,
  );
  process.exitCode = broken > 0 ? 1 : 0;
}
