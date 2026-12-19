"use client";

import {
  PortraitIndex,
  mergeReadings,
  readScreenshot,
  type ImportedCard,
  type ReferencePortrait,
  type RgbaImage,
} from "@mcoc/roster-import";
import { createTesseractReader } from "@mcoc/roster-import/tesseract";

import type { ChampionOption } from "../types";

/** Everything here runs in the browser: the screenshots never leave the device and nothing is stored. */

export type ImportStatus =
  | { phase: "portraits"; done: number; total: number }
  | { phase: "engine" }
  | { phase: "reading"; file: number; files: number; done: number; total: number };

function toRgba(bitmap: ImageBitmap): RgbaImage {
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser cannot read images.");
  context.drawImage(bitmap, 0, 0);
  const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
  return { width: bitmap.width, height: bitmap.height, data };
}

export async function fileToRgba(file: File): Promise<RgbaImage> {
  const bitmap = await createImageBitmap(file);
  try {
    return toRgba(bitmap);
  } finally {
    bitmap.close();
  }
}

async function portraitToRgba(url: string): Promise<RgbaImage | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const bitmap = await createImageBitmap(await response.blob(), {
      resizeWidth: 128,
      resizeHeight: 128,
      resizeQuality: "high",
    });
    try {
      return toRgba(bitmap);
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}

// Building the index loads a few hundred portraits: do it once per page visit.
let indexPromise: Promise<{ index: PortraitIndex; loaded: number }> | undefined;
let indexedFor: readonly ChampionOption[] | undefined;

async function loadIndex(
  champions: readonly ChampionOption[],
  onProgress: (done: number, total: number) => void,
) {
  if (indexPromise && indexedFor === champions) return indexPromise;
  indexedFor = champions;
  indexPromise = (async () => {
    const references: ReferencePortrait[] = [];
    let done = 0;
    let next = 0;
    const worker = async () => {
      while (next < champions.length) {
        const champion = champions[next++]!;
        const image = await portraitToRgba(champion.portraitUrl);
        if (image) {
          references.push({
            id: String(champion.id),
            championClass: champion.championClass,
            image,
          });
        }
        onProgress(++done, champions.length);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    return { index: PortraitIndex.build(references), loaded: references.length };
  })();
  // A failed attempt must not stick.
  indexPromise.catch(() => {
    indexPromise = undefined;
  });
  return indexPromise;
}

export class ImportError extends Error {}

/** Reads Battle Deck and My Champions screenshots and returns the distinct cards found, ready for review. */
export async function importFromScreenshots(
  files: readonly File[],
  champions: readonly ChampionOption[],
  onStatus: (status: ImportStatus) => void,
): Promise<{ cards: ImportedCard[]; screenshotsWithCards: number }> {
  const { index, loaded } = await loadIndex(champions, (done, total) =>
    onStatus({ phase: "portraits", done, total }),
  );
  if (loaded < Math.min(20, champions.length)) {
    throw new ImportError(
      "The champion portraits could not be loaded, so champions cannot be recognised. Try again later.",
    );
  }
  onStatus({ phase: "engine" });
  const origin = window.location.origin;
  const reader = await createTesseractReader({
    langPath: `${origin}/tesseract`,
    gzip: true,
    workerPath: `${origin}/tesseract/worker.min.js`,
    corePath: `${origin}/tesseract`,
  });
  try {
    const readings = [];
    let screenshotsWithCards = 0;
    for (const [i, file] of files.entries()) {
      const image = await fileToRgba(file);
      const found = await readScreenshot(image, {
        reader,
        portraits: index,
        // The My Champions screen prints the champion's name.
        champions: champions.map((c) => ({
          id: String(c.id),
          name: c.name,
          championClass: c.championClass,
        })),
        onProgress: (done, total) =>
          onStatus({ phase: "reading", file: i + 1, files: files.length, done, total }),
      });
      if (found.length > 0) screenshotsWithCards++;
      readings.push(...found);
    }
    return { cards: mergeReadings(readings), screenshotsWithCards };
  } finally {
    await reader.terminate();
  }
}
