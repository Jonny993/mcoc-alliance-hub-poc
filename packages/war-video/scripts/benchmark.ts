/* eslint-disable no-console */
/**
 * Runs the whole video import on frames cut from a screen recording and reports how it did.
 *
 *   ffmpeg -i recording.mp4 -vf fps=2 frames/f%03d.png
 *   pnpm --filter @mcoc/war-video benchmark -- <frames-dir> <portraits-dir> [truth.json] [sheet.png]
 *
 * - frames-dir:    PNG frames, in order (stay local, e.g. .data/war-video)
 * - portraits-dir: reference portraits, one image per champion, file name = champion id
 * - truth.json:    optional, `{ "15": "baronzemo", "20": "captainbritain" }` (node -> champion id)
 * - sheet.png:     optional contact sheet: video crop | best guess | second guess, to check by eye
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import sharp, { type OverlayOptions } from "sharp";
import { PortraitIndex } from "@mcoc/roster-import";
import { createTesseractPool } from "@mcoc/roster-import/tesseract";
import { loadImage } from "./load-image";
import { VideoAnalyzer, WAR_MAP_INDEX, WAR_TILE_INDEX, modalOvalWidth } from "../src/index";

const [framesDir, portraitsDir, truthFile, sheetFile] = process.argv.slice(2);
if (!framesDir || !portraitsDir) {
  console.error("Usage: benchmark <frames-dir> <portraits-dir> [truth.json] [sheet.png]");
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
  references.push({
    id: file.replace(/\.[^.]+$/, ""),
    image: await loadImage(path.join(portraitsDir, file)),
  });
}
console.log(`${references.length} reference portraits`);
const portraits = PortraitIndex.build(references, WAR_MAP_INDEX);
const tilePortraits = PortraitIndex.build(references, WAR_TILE_INDEX);
const reader = await createTesseractPool(
  { langPath, cachePath: path.join(process.env.TMPDIR ?? "/tmp", "tesseract-cache") },
  4,
);

const files = fs
  .readdirSync(framesDir)
  .filter((f) => /\.(png|jpe?g)$/i.test(f))
  .sort();
const started = Date.now();
const sample = [0, 1, 2, 3, 4, 5].map((i) => files[Math.floor((i / 6) * files.length)]!);
const width = modalOvalWidth(
  await Promise.all(sample.map((f) => loadImage(path.join(framesDir, f)))),
);
if (!width) {
  console.error("No node ovals found in the sample frames.");
  process.exit(1);
}
console.log(`oval width ${width}`);
const analyzer = new VideoAnalyzer({ reader, portraits, tilePortraits, ovalWidth: width });
const frames = new Map<number, Awaited<ReturnType<typeof loadImage>>>();
for (const [i, file] of files.entries()) {
  const image = await loadImage(path.join(framesDir, file));
  frames.set(i, image);
  await analyzer.addFrame(image, i);
}
const readings = analyzer.result();
console.log(
  `${files.length} frames, ${readings.length} nodes, ${((Date.now() - started) / 1000).toFixed(1)} s`,
);

const truth: Record<string, string> = truthFile
  ? JSON.parse(fs.readFileSync(truthFile, "utf8"))
  : {};
let known = 0;
let right = 0;
for (const r of readings) {
  const top = r.candidates
    .slice(0, 3)
    .map((c) => `${c.id} ${c.score.toFixed(2)}`)
    .join(" | ");
  const want = truth[String(r.node)];
  let mark = "";
  if (want) {
    known++;
    const rank = r.candidates.findIndex((c) => c.id === want);
    if (rank === 0) right++;
    mark = rank === 0 ? "  OK" : `  WANT ${want} (rank ${rank < 0 ? ">8" : rank + 1})`;
  }
  console.log(
    `#${String(r.node).padStart(2)} ${r.state.padEnd(7)} x${String(r.sightings).padStart(2)}  ${top}${mark}`,
  );
}
if (known) console.log(`truth: ${right}/${known} best guesses right`);
const counts = { sure: 0, doubt: 0, missing: 0 };
for (const r of readings) counts[r.state]++;
console.log(
  `sure ${counts.sure}, doubt ${counts.doubt}, missing ${counts.missing}, not seen ${50 - readings.length}`,
);

if (sheetFile) {
  const refById = new Map(references.map((r) => [r.id, r.image]));
  const cell = 120;
  const tiles: OverlayOptions[] = [];
  const cols = 3;
  const jobs = readings.map(async (r, i) => {
    const out: OverlayOptions[] = [];
    const left = (i % cols) * (cell * 3 + 16);
    const top = Math.floor(i / cols) * (cell + 4);
    const frame = r.previewFrame !== null ? frames.get(r.previewFrame) : undefined;
    if (frame && r.preview) {
      const box = {
        left: Math.max(0, Math.round(r.preview.x)),
        top: Math.max(0, Math.round(r.preview.y)),
        width: Math.round(r.preview.width),
        height: Math.round(r.preview.height),
      };
      const crop = await sharp(Buffer.from(frame.data), {
        raw: { width: frame.width, height: frame.height, channels: 4 },
      })
        .extract(box)
        .resize(cell, cell, { fit: "fill" })
        .png()
        .toBuffer();
      out.push({ input: crop, left, top });
    }
    for (const [k, c] of r.candidates.slice(0, 2).entries()) {
      const ref = refById.get(c.id);
      if (!ref) continue;
      const png = await sharp(Buffer.from(ref.data), {
        raw: { width: ref.width, height: ref.height, channels: 4 },
      })
        .resize(cell, cell, { fit: "fill" })
        .png()
        .toBuffer();
      out.push({ input: png, left: left + (k + 1) * (cell + 2), top });
    }
    const label = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="16"><text x="2" y="12" font-size="12" fill="yellow">#${r.node} ${r.state} ${r.candidates[0]?.id ?? ""}</text></svg>`,
    );
    out.push({ input: label, left, top });
    return out;
  });
  tiles.push(...(await Promise.all(jobs)).flat());
  const rows = Math.ceil(readings.length / cols);
  await sharp({
    create: {
      width: cols * (cell * 3 + 16),
      height: rows * (cell + 4),
      channels: 3,
      background: "#222",
    },
  })
    .composite(tiles)
    .png()
    .toFile(sheetFile);
  console.log(`sheet written to ${sheetFile}`);
}
await reader.terminate();
