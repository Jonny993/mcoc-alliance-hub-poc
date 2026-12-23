import { resample } from "./image";
import type { Candidate, ChampionClass, ReferencePortrait, Rect, RgbaImage } from "./types";

const DESC_W = 24;
const DESC_H = 12;
/** Reference portraits are first shrunk to this size, so building the index stays cheap. */
const WORKING_SIZE = 128;
/** Height of the card's portrait window relative to its width. */
const WINDOW_ASPECT = 0.536;

/**
 * On a Battle Deck card the portrait is the same art as the champion's reference
 * portrait, framed a little differently (slightly zoomed, cut lower down). The
 * card window is compared to a handful of windows over the reference.
 */
const ZOOMS = [0.88, 0.94, 1];
const TOPS = [0.14, 0.19, 0.24, 0.29];
const SHIFTS = [-0.03, 0, 0.03];

/**
 * A small description of the card art that survives a darkened or faded card. Two sightings of the same
 * card in overlapping screenshots score close to 1 against each other, different champions 0.5 or less.
 */
export function fingerprint(image: RgbaImage, rect: Rect): Float32Array {
  return describe(image, rect);
}

function describe(
  image: RgbaImage,
  rect: Rect,
  descWidth = DESC_W,
  descHeight = DESC_H,
  grayscale = false,
): Float32Array {
  const small = resample(image, rect, descWidth, descHeight);
  const v = new Float32Array(descWidth * descHeight * (grayscale ? 1 : 3));
  let mean = 0;
  for (let i = 0, j = 0; i < small.data.length; i += 4) {
    if (grayscale) {
      v[j++] = 0.299 * small.data[i]! + 0.587 * small.data[i + 1]! + 0.114 * small.data[i + 2]!;
    } else {
      v[j++] = small.data[i]!;
      v[j++] = small.data[i + 1]!;
      v[j++] = small.data[i + 2]!;
    }
  }
  for (const x of v) mean += x;
  mean /= v.length;
  let norm = 0;
  for (let i = 0; i < v.length; i++) {
    v[i] = v[i]! - mean;
    norm += v[i]! * v[i]!;
  }
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < v.length; i++) v[i] = v[i]! / norm;
  return v;
}

interface Entry {
  id: string;
  championClass: ChampionClass | null;
  variants: Float32Array[];
  /** Length of each variant without its colours, filled in when a grey card is first compared. */
  greyLengths?: number[];
}

/** Share of the art that is colour, not light and dark, below which a card counts as drawn in grey. */
const GREY_CARD = 0.02;

/** Average of the three channels of a pixel described at `i`. */
const greyAt = (v: Float32Array, i: number) => (v[i]! + v[i + 1]! + v[i + 2]!) / 3;

/** What is left of a description (its length is 1) once the colours are taken out, squared. */
function greyShare(v: Float32Array): number {
  let share = 0;
  for (let i = 0; i < v.length; i += 3) share += 3 * greyAt(v, i) ** 2;
  return share;
}

/**
 * How the reference portrait is cut into windows and described. The defaults suit the Battle Deck card;
 * another screen frames the art differently (the war map shows an almost square, tighter crop).
 */
export interface IndexLayout {
  /** Height of the card's portrait window relative to its width. */
  aspect: number;
  zooms: readonly number[];
  tops: readonly number[];
  shifts: readonly number[];
  descWidth: number;
  descHeight: number;
  /** Compare brightness only, for art the game draws in grey (a champion already fought on the war map). */
  grayscale?: boolean;
}

export const BATTLE_DECK_INDEX: IndexLayout = {
  aspect: WINDOW_ASPECT,
  zooms: ZOOMS,
  tops: TOPS,
  shifts: SHIFTS,
  descWidth: DESC_W,
  descHeight: DESC_H,
};

export interface MatchOptions {
  /** Narrow the search to one class (the class icon was read). */
  championClass?: ChampionClass | null;
  limit?: number;
}

export function similarity(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i]! * b[i]!;
  return dot;
}

function buildEntry(ref: ReferencePortrait, layout: IndexLayout): Entry {
  const working = resample(
    ref.image,
    { x: 0, y: 0, width: ref.image.width, height: ref.image.height },
    WORKING_SIZE,
    WORKING_SIZE,
  );
  const variants: Float32Array[] = [];
  for (const zoom of layout.zooms) {
    const width = WORKING_SIZE * zoom;
    const height = Math.min(WORKING_SIZE, width * layout.aspect);
    for (const top of layout.tops) {
      for (const shift of layout.shifts) {
        const y = Math.min(WORKING_SIZE - height, WORKING_SIZE * top);
        const x = Math.min(
          WORKING_SIZE - width,
          Math.max(0, (WORKING_SIZE - width) / 2 + WORKING_SIZE * shift),
        );
        variants.push(
          describe(
            working,
            { x, y, width, height },
            layout.descWidth,
            layout.descHeight,
            layout.grayscale,
          ),
        );
      }
    }
  }
  return { id: ref.id, championClass: ref.championClass ?? null, variants };
}

export class PortraitIndex {
  private constructor(
    private readonly entries: Entry[],
    private readonly layout: IndexLayout,
  ) {}

  static build(
    references: ReferencePortrait[],
    layout: IndexLayout = BATTLE_DECK_INDEX,
  ): PortraitIndex {
    const entries = references.map((ref) => buildEntry(ref, layout));
    return new PortraitIndex(entries, layout);
  }

  /**
   * The same index, built in small slices with a pause between them, so a page stays responsive while
   * hundreds of portraits are cut into windows (on a phone the plain build can freeze it for many seconds).
   * Aborting `signal` stops it at the next pause.
   */
  static async buildAsync(
    references: ReferencePortrait[],
    {
      layout = BATTLE_DECK_INDEX,
      sliceSize = 6,
      signal,
    }: { layout?: IndexLayout; sliceSize?: number; signal?: AbortSignal } = {},
  ): Promise<PortraitIndex> {
    const entries: Entry[] = [];
    for (const [i, ref] of references.entries()) {
      entries.push(buildEntry(ref, layout));
      if ((i + 1) % sliceSize !== 0) continue;
      await new Promise((resolve) => setTimeout(resolve, 0));
      signal?.throwIfAborted();
    }
    return new PortraitIndex(entries, layout);
  }

  get size(): number {
    return this.entries.length;
  }

  /** Best candidates for the card portrait found at `window` of `screenshot`, best first. */
  match(screenshot: RgbaImage, window: Rect, options: MatchOptions = {}): Candidate[] {
    const query = describe(
      screenshot,
      window,
      this.layout.descWidth,
      this.layout.descHeight,
      this.layout.grayscale,
    );
    // The game draws a champion that is already drafted in grey: the colours of the reference do not count then.
    const grey = !this.layout.grayscale && 1 - greyShare(query) < GREY_CARD;
    const pool = options.championClass
      ? this.entries.filter(
          (e) => e.championClass === null || e.championClass === options.championClass,
        )
      : this.entries;
    const scored: Candidate[] = [];
    for (const entry of pool) {
      let best = -1;
      if (grey) entry.greyLengths ??= entry.variants.map((v) => Math.sqrt(greyShare(v)) || 1);
      for (const [n, variant] of entry.variants.entries()) {
        let dot = 0;
        for (let i = 0; i < query.length; i++) dot += query[i]! * variant[i]!;
        if (grey) dot /= entry.greyLengths![n]!;
        if (dot > best) best = dot;
      }
      scored.push({ id: entry.id, score: best });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, options.limit ?? 3);
  }
}
