# @mcoc/roster-import

Reads a roster from screenshots of the in-game **Battle Deck** screen: pixels in, structured cards out. Pure TypeScript, no React, no database. Free and open-source tools only (Tesseract for the digits). Research and results: [docs/research/roster-import-from-screenshots.md](../../docs/research/roster-import-from-screenshots.md).

```ts
const portraits = PortraitIndex.build(references); // one portrait image per champion
const reader = await createTesseractReader({ langPath, gzip: true }); // from "@mcoc/roster-import/tesseract"
const readings = await readScreenshot(image, { reader, portraits });
const cards = mergeReadings(readingsOfAllScreenshots); // dedupe + flags for the review screen
```

- `RgbaImage` is raw RGBA pixels (same shape as a browser `ImageData`); decoding files is the caller's job (canvas in the browser, `sharp` in `scripts/`).
- **Adding another screen** means adding a `CardLayout` (`src/layouts/`): it finds the cards and says where the pieces are. The rest of the pipeline does not change.
- A Battle Deck picture **cut down to a few rows of cards** (no header, no buttons) works too: it is told apart from the My Champions screen by the rank line under the stars.
- `TextReader` is the only OCR contract; tests use a fake one.
- Game art is never part of this package: tests use synthetic images, and your own screenshots and reference portraits stay in `.data/` (git-ignored).

Benchmark: `pnpm --filter @mcoc/roster-import benchmark -- <screenshots-dir> <portraits-dir> [truth.json]`.

## Checking old cases

Every screenshot that was once read wrong is kept, with the cards it should give, in `.data/import-cases/` (git-ignored: game art and other players' rosters never go into the repository).

```bash
pnpm import:check                      # read them all again and compare
pnpm import:check --accept <file>...   # save what is read now as right (without files: every picture)
```

To add a case, copy the picture into the folder, run the check, compare the cards it lists with the picture and `--accept` it once they are right. Each picture is also read smaller and brighter, as phones and chat apps deliver it. Lost or changed values are listed as `BROKEN` and the command fails; values that were unknown and are now read are listed as `better`. It needs the champion portraits (`assets:backup` and `assets:optimize` of `@mcoc/game-data`); champion classes are not used, so a match can differ slightly from the app.
