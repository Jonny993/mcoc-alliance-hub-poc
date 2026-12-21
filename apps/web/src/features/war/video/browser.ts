"use client";

import { PortraitIndex, type RgbaImage } from "@mcoc/roster-import";
import { createTesseractPool } from "@mcoc/roster-import/tesseract";
import {
  VideoAnalyzer,
  WAR_MAP_INDEX,
  WAR_TILE_INDEX,
  modalOvalWidth,
  type NodeReading,
  type Sighting,
} from "@mcoc/war-video";

import { loadReferences, type PortraitSource } from "@/features/roster/import/browser";

/**
 * Everything here runs in the browser: the video never leaves the device, nothing is stored, and the
 * frames are dropped as soon as they are read.
 */

export type VideoStatus =
  | { phase: "portraits"; done: number; total: number }
  | { phase: "engine" }
  | { phase: "frames"; done: number; total: number };

export class VideoImportError extends Error {}

/** One frame every half second is enough: the map is panned slowly. */
const FRAME_STEP = 0.5;
/** A longer recording is sampled more sparsely instead of taking for ever. */
const MAX_FRAMES = 240;
/** Frames wider than this are shrunk: the reading does not depend on the size, only the time it takes. */
const MAX_WIDTH = 1600;

/** Rejects when a step of the video never answers (some browsers stay silent for formats they cannot decode). */
function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new VideoImportError(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new VideoImportError(message));
      },
    );
  });
}

const CANNOT_PLAY =
  "This browser cannot play that video. Try an .mp4 (H.264) recorded on your phone.";

function openVideo(file: File): Promise<{ video: HTMLVideoElement; url: string }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.preload = "auto";
  // iOS Safari loads only the metadata of a video that is not playing, and never fires "loadeddata" for it.
  const opened = new Promise<{ video: HTMLVideoElement; url: string }>((resolve, reject) => {
    video.onloadedmetadata = () => resolve({ video, url });
    video.onerror = () => reject(new VideoImportError(CANNOT_PLAY));
  });
  video.src = url;
  video.load();
  return withTimeout(opened, 30_000, CANNOT_PLAY).catch((error: unknown) => {
    URL.revokeObjectURL(url);
    throw error;
  });
}

function seek(video: HTMLVideoElement, time: number): Promise<void> {
  const done = new Promise<void>((resolve, reject) => {
    video.onseeked = () => resolve();
    video.onerror = () => reject(new VideoImportError("The video could not be read."));
    video.currentTime = time;
  });
  return withTimeout(done, 20_000, CANNOT_PLAY);
}

function grab(video: HTMLVideoElement, canvas: HTMLCanvasElement): RgbaImage {
  const scale = Math.min(1, MAX_WIDTH / video.videoWidth);
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new VideoImportError("This browser cannot read video frames.");
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  return { width: canvas.width, height: canvas.height, data };
}

/** A small picture of what a node looked like in the video, so a guess can be checked by eye. */
function crop(image: RgbaImage, box: Sighting["portrait"]): string {
  const x = Math.max(0, Math.round(box.x));
  const y = Math.max(0, Math.round(box.y));
  const width = Math.min(image.width - x, Math.round(box.width));
  const height = Math.min(image.height - y, Math.round(box.height));
  if (width <= 0 || height <= 0) return "";
  const piece = new ImageData(width, height);
  for (let row = 0; row < height; row++) {
    const from = ((y + row) * image.width + x) * 4;
    piece.data.set(image.data.subarray(from, from + width * 4), row * width * 4);
  }
  const source = document.createElement("canvas");
  source.width = width;
  source.height = height;
  source.getContext("2d")?.putImageData(piece, 0, 0);
  const out = document.createElement("canvas");
  out.width = 96;
  out.height = Math.round((96 * height) / width);
  out.getContext("2d")?.drawImage(source, 0, 0, out.width, out.height);
  return out.toDataURL("image/jpeg", 0.8);
}

export interface VideoResult {
  readings: NodeReading[];
  /** Picture of each node, by node number. */
  pictures: Map<number, string>;
  /** Champions whose portrait could not be loaded: they can never be recognised. */
  missingPortraits: string[];
}

interface Prepared {
  portraits: PortraitIndex;
  tilePortraits: PortraitIndex;
  missing: string[];
  loaded: number;
}

// Loading the portraits and cutting them into windows is the slowest start-up step: do it once per page visit,
// and start it as soon as the import window opens so it is usually done when the video is picked.
let preparedPromise: Promise<Prepared> | undefined;
let preparedFor: readonly PortraitSource[] | undefined;
let loadProgress = { done: 0, total: 0 };
const progressListeners = new Set<(done: number, total: number) => void>();

/** Starts (or joins) the preparation. `onProgress` follows the portraits being loaded, even if it started earlier. */
export function prepareVideoImport(
  champions: readonly PortraitSource[],
  onProgress?: (done: number, total: number) => void,
): Promise<Prepared> {
  if (onProgress) {
    progressListeners.add(onProgress);
    if (loadProgress.total > 0) onProgress(loadProgress.done, loadProgress.total);
  }
  if (!preparedPromise || preparedFor !== champions) {
    preparedFor = champions;
    loadProgress = { done: 0, total: 0 };
    preparedPromise = (async () => {
      const { references, loaded, missing } = await loadReferences(champions, (done, total) => {
        loadProgress = { done, total };
        for (const listener of progressListeners) listener(done, total);
      });
      // Built in small slices: on a phone the plain build freezes the page for many seconds.
      const portraits = await PortraitIndex.buildAsync(references, WAR_MAP_INDEX);
      const tilePortraits = await PortraitIndex.buildAsync(references, WAR_TILE_INDEX);
      return { portraits, tilePortraits, missing, loaded };
    })();
    // A failed attempt must not stick.
    preparedPromise.catch(() => {
      preparedPromise = undefined;
    });
  }
  const result = preparedPromise;
  if (onProgress) {
    const done = () => progressListeners.delete(onProgress);
    result.then(done, done);
  }
  return result;
}

/** Reads a screen recording of the war map and returns what it shows on each node. */
export async function importFromVideo(
  file: File,
  champions: readonly PortraitSource[],
  onStatus: (status: VideoStatus) => void,
): Promise<VideoResult> {
  const { portraits, tilePortraits, loaded, missing } = await prepareVideoImport(
    champions,
    (done, total) => onStatus({ phase: "portraits", done, total }),
  );
  if (loaded < Math.min(20, champions.length)) {
    throw new VideoImportError(
      "The champion portraits could not be loaded, so champions cannot be recognised. Try again later.",
    );
  }
  onStatus({ phase: "engine" });
  const origin = window.location.origin;
  // The numbers are small and many: a few engines read them side by side, off the main thread.
  // A phone has less memory to spare: two engines there.
  const phone = window.matchMedia("(pointer: coarse)").matches;
  const engines = phone ? 2 : Math.max(2, Math.min(4, (navigator.hardwareConcurrency ?? 4) - 1));
  const reader = await createTesseractPool(
    {
      langPath: `${origin}/tesseract`,
      gzip: true,
      workerPath: `${origin}/tesseract/worker.min.js`,
      corePath: `${origin}/tesseract`,
    },
    engines,
  );
  const { video, url } = await openVideo(file);
  try {
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration < 1) {
      throw new VideoImportError("The video is too short to read.");
    }
    const step = Math.max(FRAME_STEP, duration / MAX_FRAMES);
    const times: number[] = [];
    for (let t = 0.1; t < duration - 0.05; t += step) times.push(t);
    const canvas = document.createElement("canvas");

    // The zoom of a recording is fixed: find the size of the node ovals on a few frames spread over it.
    const sample: RgbaImage[] = [];
    for (let i = 0; i < 6; i++) {
      await seek(video, times[Math.floor((i / 6) * times.length)]!);
      const frame = grab(video, canvas);
      sample.push({ ...frame, data: new Uint8ClampedArray(frame.data) });
    }
    const ovalWidth = modalOvalWidth(sample);
    if (ovalWidth === null) {
      throw new VideoImportError(
        "No node numbers were found. Record the war map with the node numbers visible, zoomed in, and scroll slowly.",
      );
    }

    const best = new Map<number, { score: number; picture: string }>();
    const analyzer = new VideoAnalyzer({
      reader,
      portraits,
      tilePortraits,
      ovalWidth,
      onSighting: (sighting, image) => {
        const score = sighting.candidates[0]?.score ?? 0;
        // Keep the picture of the clearest sighting only; a node nobody could read keeps its first one.
        const known = best.get(sighting.node!);
        if (!known || score > known.score) {
          best.set(sighting.node!, { score, picture: crop(image, sighting.portrait) });
        }
      },
    });
    // The browser decodes the next frame while this one is analysed.
    await seek(video, times[0]!);
    let frame = grab(video, canvas);
    for (const [i, time] of times.entries()) {
      void time;
      const next = i + 1 < times.length ? seek(video, times[i + 1]!) : undefined;
      await analyzer.addFrame(frame, i);
      onStatus({ phase: "frames", done: i + 1, total: times.length });
      // Let the page repaint the progress bar.
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (next) {
        await next;
        frame = grab(video, canvas);
      }
    }
    return {
      readings: analyzer.result(),
      pictures: new Map([...best].map(([node, value]) => [node, value.picture])),
      missingPortraits: missing,
    };
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute("src");
    video.load();
    await reader.terminate();
  }
}
