/* eslint-disable no-console */
/**
 * Runs the whole import on a folder of screenshots and reports how it did.
 *
 *   pnpm --filter @mcoc/roster-import benchmark -- <screenshots-dir> <portraits-dir> [truth.json]
 *
 * - screenshots-dir: your Battle Deck screenshots (stay local, e.g. .data/roster-screenshots)
 * - portraits-dir:   reference portraits, one image per champion, file name = champion id
 *                    (e.g. .data/assets/optimized/champions)
 * - truth.json:      optional, `{ "<screenshot file>": [ { "champion": "dust", "stars": 7, "rank": 5, "signature": 200, "ascension": 2 }, ... ] }`
 *                    Cards are matched by champion + stars.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { loadImage } from "./load-image";
import { PortraitIndex, mergeReadings, readScreenshot, type CardReading } from "../src/index";
import { createTesseractReader } from "../src/tesseract-reader";

const [shotsDir, portraitsDir, truthFile] = process.argv.slice(2);
if (!shotsDir || !portraitsDir) {
  console.error("Usage: benchmark <screenshots-dir> <portraits-dir> [truth.json]");
  process.exit(1);
}

const require = createRequire(import.meta.url);
const langPath = path.join(
  path.dirname(require.resolve("@tesseract.js-data/eng/package.json")),
  "4.0.0_best_int",
);

const references = [];
for (const file of fs.readdirSync(portraitsDir).sort()) {
  if (!/\.(webp|png|jpe?g)$/i.test(file)) continue;
  // "<id>_<name>.webp" or "<name>.webp": the id is whatever the truth file calls the champion.
  references.push({
    id: file.replace(/\.[^.]+$/, ""),
    image: await loadImage(path.join(portraitsDir, file)),
  });
}
console.log(`${references.length} reference portraits`);
const portraits = PortraitIndex.build(references);
const reader = await createTesseractReader({
  langPath,
  cachePath: path.join(process.env.TMPDIR ?? "/tmp", "tesseract-cache"),
});

const files = fs
  .readdirSync(shotsDir)
  .filter((f) => /\.(png|jpe?g)$/i.test(f))
  .sort();
const all: CardReading[] = [];
const perFile = new Map<string, CardReading[]>();
const started = Date.now();
for (const file of files) {
  const readings = await readScreenshot(await loadImage(path.join(shotsDir, file)), {
    reader,
    portraits,
  });
  perFile.set(file, readings);
  all.push(...readings);
  console.log(`${file}: ${readings.length} cards`);
}
await reader.terminate();
console.log(`read ${all.length} cards in ${((Date.now() - started) / 1000).toFixed(1)}s`);

if (process.env.DUMP) {
  for (const [file, readings] of perFile) {
    for (const r of readings) {
      const top = r.candidates.map((c) => `${c.id}:${c.score.toFixed(2)}`).join(" ");
      console.log(
        `${file} x${r.box.x} y${r.box.y} ${r.stars}* R${r.rank} S${r.signature} A${r.ascension} ${top}`,
      );
    }
  }
}
if (process.env.PAIRS) {
  const { similarity } = await import("../src/portrait-index");
  const flat = [...perFile.entries()].flatMap(([file, rs]) => rs.map((r) => ({ file, r })));
  for (let i = 0; i < flat.length; i++)
    for (let j = i + 1; j < flat.length; j++) {
      const a = flat[i]!,
        b = flat[j]!;
      if (a.file === b.file || a.r.stars !== b.r.stars || Math.abs(a.r.box.x - b.r.box.x) > 14)
        continue;
      const sim = similarity(a.r.fingerprint, b.r.fingerprint);
      if (sim < 0.45) continue;
      const same = a.r.candidates[0]?.id === b.r.candidates[0]?.id;
      console.log(
        `pair ${sim.toFixed(2)} ${same ? "same" : "DIFF"} ${a.file}@${a.r.box.y} ${a.r.candidates[0]?.id}(R${a.r.rank}) | ${b.file}@${b.r.box.y} ${b.r.candidates[0]?.id}(R${b.r.rank})`,
      );
    }
}
const merged = mergeReadings(all);
if (process.env.DUMP) {
  for (const c of merged)
    console.log(
      `merged ${c.championId} ${c.stars}* R${c.rank} S${c.signature} A${c.ascension} seen ${c.seen}`,
    );
}
const issues = new Map<string, number>();
for (const card of merged) for (const i of card.issues) issues.set(i, (issues.get(i) ?? 0) + 1);
console.log(`\n${merged.length} distinct cards after merging overlaps`);
console.log(
  "flagged for review:",
  Object.fromEntries(issues),
  `(${merged.filter((c) => c.issues.length > 0).length} cards)`,
);
for (const card of merged.filter((c) => c.issues.length > 0)) {
  console.log(
    `  review: ${card.championId} ${card.stars}* R${card.rank} S${card.signature} A${card.ascension} seen ${card.seen}x -> ${card.issues.join(", ")}`,
  );
}
const margins = all
  .filter((r) => r.candidates.length > 1)
  .map((r) => r.candidates[0]!.score - r.candidates[1]!.score)
  .sort((a, b) => a - b);
console.log(
  "portrait margin (best - second): min",
  margins[0]?.toFixed(2),
  "p5",
  margins[Math.floor(margins.length * 0.05)]?.toFixed(2),
  "median",
  margins[Math.floor(margins.length / 2)]?.toFixed(2),
);

if (truthFile) {
  const truth = JSON.parse(fs.readFileSync(truthFile, "utf8")) as Record<
    string,
    { champion: string; stars: number; rank: number; signature: number; ascension: number }[]
  >;
  const tally = {
    cards: 0,
    found: 0,
    top1: 0,
    top3: 0,
    stars: 0,
    rank: 0,
    signature: 0,
    ascension: 0,
    class: 0,
  };
  for (const [file, cards] of Object.entries(truth)) {
    const readings = perFile.get(file) ?? [];
    for (const t of cards) {
      tally.cards++;
      const r = readings.find(
        (x) => x.stars === t.stars && x.candidates.some((c) => c.id === t.champion),
      );
      if (!r) continue;
      tally.found++;
      if (r.candidates[0]!.id === t.champion) tally.top1++;
      tally.top3++;
      if (r.rank === t.rank) tally.rank++;
      if (r.signature === t.signature) tally.signature++;
      if (r.ascension === t.ascension) tally.ascension++;
    }
  }
  const pct = (n: number, d: number) => (d ? `${((n / d) * 100).toFixed(1)}%` : "n/a");
  console.log("\nAgainst the truth file:");
  console.log(
    `  champion in top 3: ${pct(tally.found, tally.cards)}   first guess: ${pct(tally.top1, tally.cards)}`,
  );
  console.log(
    `  rank: ${pct(tally.rank, tally.found)}  signature: ${pct(tally.signature, tally.found)}  ascension: ${pct(tally.ascension, tally.found)}  (of the cards found)`,
  );
}
