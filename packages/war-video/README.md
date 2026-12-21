# @mcoc/war-video

Reads the opposing defenders of a war map from frames of a screen recording: pixels in, one reading per node out. Pure TypeScript, no React, no database. Free and open-source tools only (Tesseract for the node numbers, portrait matching from `@mcoc/roster-import`). How it works and the results: [docs/research/war-map-from-video.md](../../docs/research/war-map-from-video.md).

```ts
const width = modalOvalWidth(sampleFrames); // zoom of the recording
const analyzer = new VideoAnalyzer({
  reader, // a TextReader (Tesseract)
  portraits: PortraitIndex.build(references, WAR_MAP_INDEX),
  tilePortraits: PortraitIndex.build(references, WAR_TILE_INDEX), // optional: fought nodes
  ovalWidth: width,
});
for (const [i, frame] of frames.entries()) await analyzer.addFrame(frame, i);
const nodes = analyzer.result(); // NodeReading[]: node, state (sure | doubt | missing), candidates
```

- Decoding the video (frames from a `<video>`) is the caller's job; see `apps/web/src/features/war/video/browser.ts`.
- Game art is never part of this package: tests use synthetic images, and recordings, frames and reference portraits stay in `.data/` (git-ignored).

Benchmark on frames cut with ffmpeg:

```sh
ffmpeg -i recording.mp4 -vf fps=2 .data/war-video/frames/f%03d.png
pnpm --filter @mcoc/war-video benchmark -- .data/war-video/frames .data/assets/optimized/champions [truth.json] [sheet.png]
```
