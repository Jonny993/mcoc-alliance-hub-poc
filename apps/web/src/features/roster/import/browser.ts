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

export function toRgba(bitmap: ImageBitmap): RgbaImage {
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

/** What the portrait loader needs to know about a champion. */
export interface PortraitSource {
  id: number;
  name: string;
  championClass: ChampionOption["championClass"];
  portraitUrl: string;
}

export interface LoadedReferences {
  references: ReferencePortrait[];
  loaded: number;
  missing: string[];
}

// Loading a few hundred portraits is the slow part of building an index: do it once per page visit,
// and let every importer (screenshots, war video) build its own index from the same pictures.
let referencesPromise: Promise<LoadedReferences> | undefined;
let referencesFor: readonly PortraitSource[] | undefined;

export async function loadReferences(
  champions: readonly PortraitSource[],
  onProgress: (done: number, total: number) => void,
): Promise<LoadedReferences> {
  if (referencesPromise && referencesFor === champions) return referencesPromise;
  referencesFor = champions;
  referencesPromise = (async () => {
    const references: ReferencePortrait[] = [];
    const missing: string[] = [];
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
        } else {
          missing.push(champion.name);
        }
        onProgress(++done, champions.length);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    return { references, loaded: references.length, missing };
  })();
  // A failed attempt must not stick.
  referencesPromise.catch(() => {
    referencesPromise = undefined;
  });
  return referencesPromise;
}

async function loadIndex(
  champions: readonly ChampionOption[],
  onProgress: (done: number, total: number) => void,
) {
  const { references, loaded, missing } = await loadReferences(champions, onProgress);
  return { index: PortraitIndex.build(references), loaded, missing };
}

/** A small picture of the card's portrait as it looked in the screenshot, so a guess can be checked by eye. */
function cropToDataUrl(
  image: RgbaImage,
  box: { x: number; y: number; width: number; height: number },
): string {
  const source = document.createElement("canvas");
  source.width = image.width;
  source.height = image.height;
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
  source.width = crop.width;
  source.height = crop.height;
  source.getContext("2d")!.putImageData(crop, 0, 0);
  outContext.drawImage(source, 0, 0, out.width, out.height);
  return out.toDataURL("image/jpeg", 0.8);
}

export class ImportError extends Error {}

/** Reads Battle Deck and My Champions screenshots and returns the distinct cards found, ready for review. */
export async function importFromScreenshots(
  files: readonly File[],
  champions: readonly ChampionOption[],
  onStatus: (status: ImportStatus) => void,
): Promise<{
  cards: ImportedCard[];
  screenshotsWithCards: number;
  /** Champions whose portrait could not be loaded: they can never be recognised. */
  missingPortraits: string[];
  pictures: Map<ImportedCard, string>;
}> {
  const { index, loaded, missing } = await loadIndex(champions, (done, total) =>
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
    const pictures = new Map<unknown, string>();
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
        sourceIndex: i,
        onProgress: (done, total) =>
          onStatus({ phase: "reading", file: i + 1, files: files.length, done, total }),
      });
      if (found.length > 0) screenshotsWithCards++;
      for (const reading of found) pictures.set(reading, cropToDataUrl(image, reading.box));
      readings.push(...found);
    }
    const cards = mergeReadings(readings);
    return {
      cards,
      screenshotsWithCards,
      missingPortraits: missing,
      pictures: new Map(cards.map((card) => [card, pictures.get(card.source) ?? ""])),
    };
  } finally {
    await reader.terminate();
  }
}
