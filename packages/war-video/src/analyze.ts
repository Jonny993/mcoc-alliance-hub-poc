import type {
  Candidate,
  IndexLayout,
  PortraitIndex,
  Rect,
  RgbaImage,
  TextReader,
} from "@mcoc/roster-import";

import { MAX_NODE, readNodeNumber } from "./digits";
import { findOvals, luminance } from "./ovals";
import type { NodeReading, Oval, Sighting } from "./types";
import { readingFor } from "./vote";

/**
 * Reference portraits are cut into windows to find the part the war map shows: a nearly square crop of
 * the face and shoulders, more or less zoomed.
 */
export const WAR_MAP_INDEX: IndexLayout = {
  aspect: 1,
  zooms: [0.6, 0.7, 0.8, 0.9, 1],
  tops: [0, 0.1, 0.2, 0.3],
  shifts: [-0.06, 0, 0.06],
  descWidth: 16,
  descHeight: 16,
};

/** The same windows, for the small grey tile the game shows once a node has been fought. */
export const WAR_TILE_INDEX: IndexLayout = { ...WAR_MAP_INDEX, grayscale: true };

/**
 * Where the defender's portrait frame sits, relative to the oval's width and centre (the zoom does not
 * change this). The rectangle is the picture's frame, grey metal lines included.
 */
export function portraitWindow(oval: Oval): Rect {
  const w = oval.width;
  return { x: oval.x - 0.43 * w, y: oval.y - 3.65 * w, width: 1.58 * w, height: 1.45 * w };
}

/** The art inside the frame: what is compared with the reference portraits. */
export function portraitArt(frame: Rect): Rect {
  return {
    x: frame.x + frame.width * 0.06,
    y: frame.y + frame.height * 0.06,
    width: frame.width * 0.88,
    height: frame.height * 0.88,
  };
}

/**
 * Once a node has been fought the game replaces the card with a small grey picture of the defender, up and to
 * the right of the node, with a coloured badge on its edge that counts the deaths.
 */
export function tileWindow(oval: Oval): Rect {
  const w = oval.width;
  const width = 1.15 * w;
  const height = 1.1 * w;
  return { x: oval.x + 0.33 * w - width / 2, y: oval.y - 2.05 * w - height / 2, width, height };
}

/** The coloured death-count badge on the tile's right edge: saturated red, green or yellow. */
export function tilePresent(image: RgbaImage, tile: Rect): boolean {
  const x0 = Math.round(tile.x + tile.width * 0.9);
  const x1 = Math.round(tile.x + tile.width * 1.35);
  const y0 = Math.round(tile.y - tile.height * 0.1);
  const y1 = Math.round(tile.y + tile.height * 0.5);
  let saturated = 0;
  let total = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (x < 0 || y < 0 || x >= image.width || y >= image.height) continue;
      const i = (y * image.width + x) * 4;
      const r = image.data[i]!;
      const g = image.data[i + 1]!;
      const b = image.data[i + 2]!;
      total++;
      if (Math.max(r, g, b) > 140 && Math.max(r, g, b) - Math.min(r, g, b) > 110 && b < 120) {
        saturated++;
      }
    }
  }
  return total > 0 && saturated / total >= 0.2;
}

/**
 * Tells a card from something that only sits where a card would be: an empty node, or a panel of the
 * game's interface drawn over it. A card's picture has a light metal frame (top and left lines) around a
 * darker picture; a panel is flat.
 */
export function cardPresent(image: RgbaImage, lum: Float32Array, frame: Rect): boolean {
  const mean = (x0: number, y0: number, x1: number, y1: number): number => {
    let sum = 0;
    let count = 0;
    for (let y = Math.round(y0); y <= Math.round(y1); y++) {
      for (let x = Math.round(x0); x <= Math.round(x1); x++) {
        sum += lum[y * image.width + x]!;
        count++;
      }
    }
    return count === 0 ? 0 : sum / count;
  };
  const xs: [number, number] = [frame.x + frame.width * 0.15, frame.x + frame.width * 0.85];
  const ys: [number, number] = [frame.y + frame.height * 0.2, frame.y + frame.height * 0.8];
  const top = mean(xs[0], frame.y + 2, xs[1], frame.y + 2);
  const below = mean(xs[0], frame.y + 7, xs[1], frame.y + 7);
  const edge = mean(frame.x + 1, ys[0], frame.x + 1, ys[1]);
  const inner = mean(frame.x + 7, ys[0], frame.x + 7, ys[1]);
  return top >= 45 && top >= below * 1.25 && edge >= 50 && edge >= inner * 1.8;
}

function inside(rect: Rect, image: RgbaImage): boolean {
  return (
    rect.x >= 0 &&
    rect.y >= 0 &&
    rect.x + rect.width <= image.width &&
    rect.y + rect.height <= image.height
  );
}

/** The oval width that most ovals of the sample frames share (the zoom of a recording does not change). */
export function modalOvalWidth(frames: readonly RgbaImage[]): number | null {
  const counts = new Map<number, number>();
  for (const frame of frames) {
    for (const oval of findOvals(frame, luminance(frame))) {
      const bucket = Math.round(oval.width / 2) * 2;
      counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
    }
  }
  let best: number | null = null;
  let bestCount = 0;
  for (const [width, count] of counts) {
    if (count > bestCount) {
      best = width;
      bestCount = count;
    }
  }
  return best;
}

/** Matching stops for a node once this many frames have already been matched (the vote uses the best ten). */
const ENOUGH_SIGHTINGS = 10;

export interface AnalyzerOptions {
  reader: TextReader;
  /** Built with `WAR_MAP_INDEX`. */
  portraits: PortraitIndex;
  /** Built from the same references with `WAR_TILE_INDEX`; without it fought nodes are not read. */
  tilePortraits?: PortraitIndex;
  /** Width of the node ovals in this recording, from `modalOvalWidth`. */
  ovalWidth: number;
  /** Called for every sighting with its frame, so the caller can keep a picture of the best ones. */
  onSighting?: (sighting: Sighting, image: RgbaImage) => void;
}

/**
 * Reads one recording, frame by frame. Feed it frames in any order, then ask for the result:
 * one reading per node that was seen, with the champion guesses of all its frames voted together.
 */
export class VideoAnalyzer {
  private readonly sightings = new Map<number, Sighting[]>();

  constructor(private readonly options: AnalyzerOptions) {}

  async addFrame(image: RgbaImage, frame: number): Promise<void> {
    const { reader, portraits, tilePortraits, ovalWidth } = this.options;
    const lum = luminance(image);
    const ovals = findOvals(image, lum).filter(
      (o) => Math.abs(o.width - ovalWidth) <= ovalWidth * 0.12,
    );
    // The numbers are read all at once (the reader may run several engines), the matching one by one.
    const numbers = await Promise.all(
      ovals.map((oval) =>
        inside(portraitWindow(oval), image) ? readNodeNumber(image, oval, reader) : null,
      ),
    );
    for (const [i, oval] of ovals.entries()) {
      const node = numbers[i] ?? null;
      const portrait = portraitWindow(oval);
      // A card cut off by the screen edge cannot be matched (its number was not read).
      if (node === null || node > MAX_NODE) continue;
      // Always counted as a sighting, so the node shows up even if no frame has a clear card.
      let candidates: Candidate[] = [];
      let box = portrait;
      const known = this.sightings.get(node);
      // The vote only uses the best sightings of a node: once there are enough, matching more frames is wasted time.
      const enough =
        known !== undefined &&
        known.filter((k) => k.candidates.length > 0).length >= ENOUGH_SIGHTINGS;
      if (enough) {
        // Still a sighting, so the count of frames stays true, but nothing to match.
      } else if (cardPresent(image, lum, portrait)) {
        candidates = portraits.match(image, portraitArt(portrait), { limit: 10 });
      } else if (tilePortraits) {
        const tile = tileWindow(oval);
        if (tilePresent(image, tile) && inside(tile, image)) {
          box = tile;
          candidates = tilePortraits.match(image, tile, { limit: 10 });
        }
      }
      const list = this.sightings.get(node) ?? [];
      const sighting: Sighting = { frame, oval, node, portrait: box, candidates };
      list.push(sighting);
      this.sightings.set(node, list);
      this.options.onSighting?.(sighting, image);
    }
  }

  /** One reading per node seen so far, in node order. */
  result(): NodeReading[] {
    return [...this.sightings.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([node, list]) => readingFor(node, list));
  }
}
