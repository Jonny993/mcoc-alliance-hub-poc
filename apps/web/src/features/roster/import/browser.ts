"use client";

import {
  KnownLines,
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

/** Safari keeps the pixels of a dropped canvas for a long time; an empty canvas has none to keep. */
function freeCanvas(canvas: HTMLCanvasElement) {
  canvas.width = 0;
  canvas.height = 0;
}

function toRgba(bitmap: ImageBitmap): RgbaImage {
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser cannot read images.");
  context.drawImage(bitmap, 0, 0);
  const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
  freeCanvas(canvas);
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

async function portraitToRgba(url: string, signal: AbortSignal): Promise<RgbaImage | null> {
  try {
    const response = await fetch(url, { signal });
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

interface LoadedIndex {
  index: PortraitIndex;
  loaded: number;
  missing: string[];
}

// Building the index loads a few hundred portraits and takes about 40 MB, so there is one at a time, kept only
// while the import window needs it (see `releaseImport`).
let current: { key: string; promise: Promise<LoadedIndex>; abort: AbortController } | undefined;
let loadProgress = { done: 0, total: 0 };
const progressListeners = new Set<(done: number, total: number) => void>();

/** Rejects when a step never answers, so the dialog shows a message instead of waiting for ever. */
function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new ImportError(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new ImportError(message));
      },
    );
  });
}

/** `next dev` copies the browser's messages to the terminal, so a slow import on a phone shows where its time goes. */
function stopwatch() {
  let last = performance.now();
  return (step: string) => {
    const now = performance.now();
    if (process.env.NODE_ENV === "development") {
      console.warn(`[roster import] ${step}: ${((now - last) / 1000).toFixed(1)} s`);
    }
    last = now;
  };
}

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * Starts (or joins) the preparation of the portrait index. The dialog calls it as soon as it opens, so it
 * is usually done when the screenshots are picked. `onProgress` follows it even if it started earlier.
 */
export function prepareImport(
  champions: readonly ChampionOption[],
  onProgress?: (done: number, total: number) => void,
) {
  if (onProgress) {
    progressListeners.add(onProgress);
    if (loadProgress.total > 0) onProgress(loadProgress.done, loadProgress.total);
  }
  const result = loadIndex(champions, (done, total) => {
    loadProgress = { done, total };
    for (const listener of progressListeners) listener(done, total);
  });
  if (onProgress) {
    const release = () => progressListeners.delete(onProgress);
    result.then(release, release);
  }
  return result;
}

/** Stops what is being prepared and frees the portrait index. The next import builds it again. */
export function releaseImport() {
  current?.abort.abort();
  current = undefined;
  loadProgress = { done: 0, total: 0 };
}

function loadIndex(
  champions: readonly ChampionOption[],
  onProgress: (done: number, total: number) => void,
): Promise<LoadedIndex> {
  // By content: every save sends the page a new list with the same champions, which must not start it all over.
  const key = champions.map((c) => `${c.id}:${c.portraitUrl}`).join("|");
  if (current?.key === key) return current.promise;
  releaseImport();
  const abort = new AbortController();
  const { signal } = abort;
  const promise = (async () => {
    const lap = stopwatch();
    const references: ReferencePortrait[] = [];
    const missing: string[] = [];
    let done = 0;
    let next = 0;
    const worker = async () => {
      while (next < champions.length) {
        signal.throwIfAborted();
        const champion = champions[next++]!;
        const image = await portraitToRgba(champion.portraitUrl, signal);
        if (image) {
          references.push({
            id: String(champion.id),
            championClass: champion.championClass,
            image,
          });
        } else {
          missing.push(champion.name);
        }
        signal.throwIfAborted();
        onProgress(++done, champions.length);
      }
    };
    // A phone has less memory and fewer cores to spare.
    const phone = window.matchMedia("(pointer: coarse)").matches;
    await Promise.all(Array.from({ length: phone ? 3 : 6 }, worker));
    lap("portraits loaded");
    // Built in small slices: in one go it freezes a phone for many seconds.
    const index = await PortraitIndex.buildAsync(references, { signal });
    lap("portrait index built");
    return { index, loaded: references.length, missing };
  })();
  // A failed attempt must not stick.
  promise.catch(() => {
    if (current?.promise === promise) current = undefined;
  });
  current = { key, promise, abort };
  return promise;
}

/** A small picture of the card's portrait as it looked in the screenshot, so a guess can be checked by eye. */
function cropToDataUrl(
  image: RgbaImage,
  box: { x: number; y: number; width: number; height: number },
): string {
  const source = document.createElement("canvas");
  const sourceContext = source.getContext("2d");
  const out = document.createElement("canvas");
  out.width = 112;
  out.height = Math.round((112 * box.height) / box.width);
  const outContext = out.getContext("2d");
  if (!sourceContext || !outContext) return "";
  // Only the card is drawn, not the whole screenshot.
  const crop = sourceContext.createImageData(Math.round(box.width), Math.round(box.height));
  for (let y = 0; y < crop.height; y++) {
    for (let x = 0; x < crop.width; x++) {
      const from = ((Math.round(box.y) + y) * image.width + Math.round(box.x) + x) * 4;
      const to = (y * crop.width + x) * 4;
      for (let c = 0; c < 4; c++) crop.data[to + c] = image.data[from + c]!;
    }
  }
  // Sized to the card only: a canvas as big as the screenshot is heavy on a phone.
  source.width = crop.width;
  source.height = crop.height;
  sourceContext.putImageData(crop, 0, 0);
  outContext.drawImage(source, 0, 0, out.width, out.height);
  const url = out.toDataURL("image/jpeg", 0.8);
  freeCanvas(source);
  freeCanvas(out);
  return url;
}

export class ImportError extends Error {}

/**
 * Reads Battle Deck and My Champions screenshots and returns the distinct cards found, ready for review.
 * Aborting `signal` stops it at the next card.
 */
export async function importFromScreenshots(
  files: readonly File[],
  champions: readonly ChampionOption[],
  onStatus: (status: ImportStatus) => void,
  signal: AbortSignal,
): Promise<{
  cards: ImportedCard[];
  /** Cards found in each screenshot, in the order given. 0 = nothing could be read from it. */
  cardsPerScreenshot: number[];
  /** Champions whose portrait could not be loaded: they can never be recognised. */
  missingPortraits: string[];
  pictures: Map<ImportedCard, string>;
}> {
  const { index, loaded, missing } = await prepareImport(champions, (done, total) =>
    onStatus({ phase: "portraits", done, total }),
  );
  if (loaded < Math.min(20, champions.length)) {
    throw new ImportError(
      "The champion portraits could not be loaded, so champions cannot be recognised. Try again later.",
    );
  }
  onStatus({ phase: "engine" });
  const lap = stopwatch();
  const origin = window.location.origin;
  const reader = await withTimeout(
    createTesseractReader({
      langPath: `${origin}/tesseract`,
      gzip: true,
      workerPath: `${origin}/tesseract/worker.min.js`,
      corePath: `${origin}/tesseract`,
    }),
    60_000,
    "The text reader could not start. Check the connection and try again.",
  );
  lap("text reader started");
  try {
    const readings = [];
    const pictures = new Map<unknown, string>();
    const cardsPerScreenshot: number[] = [];
    const knownLines = new KnownLines();
    for (const [i, file] of files.entries()) {
      // Let the page repaint between screenshots.
      await pause();
      signal.throwIfAborted();
      // One picture the browser cannot open must not lose the others: it is reported with a count of 0.
      const image = await fileToRgba(file).catch(() => null);
      if (!image) {
        cardsPerScreenshot.push(0);
        continue;
      }
      const found = await readScreenshot(image, {
        reader,
        portraits: index,
        knownLines,
        // The My Champions screen prints the champion's name.
        champions: champions.map((c) => ({
          id: String(c.id),
          name: c.name,
          championClass: c.championClass,
        })),
        sourceIndex: i,
        onProgress: (done, total) => {
          signal.throwIfAborted();
          onStatus({ phase: "reading", file: i + 1, files: files.length, done, total });
        },
      });
      cardsPerScreenshot.push(found.length);
      for (const reading of found) pictures.set(reading, cropToDataUrl(image, reading.box));
      readings.push(...found);
      lap(`screenshot ${i + 1} read, ${found.length} cards`);
    }
    const cards = mergeReadings(readings);
    return {
      cards,
      cardsPerScreenshot,
      missingPortraits: missing,
      pictures: new Map(cards.map((card) => [card, pictures.get(card.source) ?? ""])),
    };
  } finally {
    await reader.terminate();
  }
}
