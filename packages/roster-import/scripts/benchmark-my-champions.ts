/**
 * Reads every screenshot in a folder with the "My Champions" layout and prints what it found
 * on each card, so the maintainer can compare it with the screenshot by eye.
 *
 *   pnpm --filter @mcoc/roster-import exec tsx scripts/benchmark-my-champions.ts [folder]
 *
 * The default folder is `.data/roster-screenshots` at the repository root (git-ignored: the
 * screenshots are game images and must never be committed).
 */
import { readdir } from "node:fs/promises";
import { join, resolve } from "node:path";

import { detectLayout, myChampionsLayout, readMyChampionsCard } from "../src/index";
import { createTesseractReader } from "../src/tesseract-reader";
import { loadImage } from "./load-image";

const folder = resolve(
  process.argv[2] ?? join(import.meta.dirname, "../../../.data/roster-screenshots"),
);
const langPath = join(import.meta.dirname, "../node_modules/@tesseract.js-data/eng/4.0.0_best_int");

const files = (await readdir(folder)).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort();
const reader = await createTesseractReader({
  langPath,
  cachePath: join(folder, "..", "tesseract"),
});
let total = 0;
let ascensionUnread = 0;
let unknownAwakened = 0;

for (const file of files) {
  const image = await loadImage(join(folder, file));
  const detected = detectLayout(image, [myChampionsLayout]);
  if (!detected) {
    console.warn(`${file}: no My Champions cards found (another screen?)`);
    continue;
  }
  console.warn(`${file}: ${detected.cards.length} cards`);
  for (const card of detected.cards) {
    const reading = await readMyChampionsCard(image, card, { champions: [], reader });
    total++;
    if (reading.ascension === null) ascensionUnread++;
    if (reading.awakened === null) unknownAwakened++;
    console.warn(
      [
        `  ${reading.stars}★`,
        reading.awakened === null ? "awakened ?" : reading.awakened ? "awakened" : "not awakened",
        `A${reading.ascension ?? "?"}`,
        reading.championClass ?? "class ?",
        JSON.stringify(reading.nameText),
        reading.clipped ? "(clipped)" : "",
      ].join("  "),
    );
  }
}
await reader.terminate();
console.warn(
  `\n${total} cards, ascension unread on ${ascensionUnread}, stars unclear on ${unknownAwakened}`,
);
