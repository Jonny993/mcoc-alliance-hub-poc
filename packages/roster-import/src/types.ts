/** Raw pixels, 4 bytes per pixel (R, G, B, A), row-major. Same shape as a browser `ImageData`. */
export interface RgbaImage {
  width: number;
  height: number;
  data: Uint8Array | Uint8ClampedArray;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What a card layout tells us about one card: where each piece lives, in image pixels. */
export interface CardGeometry {
  /** Which layout found it. */
  layout: string;
  /** Rarity read from the star row, 1 to 7. */
  stars: number;
  /** The lower half of the portrait, the part that is never covered by badges. */
  portrait: Rect;
  /** The "Rank N Sig. NNN" line. */
  rankLine: Rect;
  /** The class icon next to the rating, when the layout has one. */
  classIcon: Rect | null;
  /** The ascension crest, when the layout has one. */
  ascensionCrest: Rect | null;
  /** The part of the ascension crest that holds the digit. */
  ascensionDigit: Rect | null;
  /** Bounding box of the star row, used to tell silver (awakened) from gold stars. */
  starRow?: Rect;
  /** The champion's name line, on layouts that print it. */
  nameLine?: Rect | null;
  /** True when part of the card is cut off by the screen edge. */
  clipped: boolean;
  /** The picture was cut down to some rows of cards: its pixels are those of a larger screen. */
  cropped?: boolean;
}

/**
 * A card layout knows how one in-game screen is arranged. Adding another screen
 * means adding another layout; nothing else changes.
 */
export interface CardLayout {
  id: string;
  detect(image: RgbaImage): CardGeometry[];
}

/** Reads a short line of text from an image. Implemented with Tesseract in the app. */
export interface TextReader {
  /** `whitelist` limits the characters the engine may return. */
  read(image: RgbaImage, options: { whitelist: string; kind?: "line" | "word" }): Promise<string>;
}

export type ChampionClass = "skill" | "science" | "mystic" | "cosmic" | "tech" | "mutant";

export interface ReferencePortrait {
  /** Anything that identifies the champion to the caller (slug or database id). */
  id: string;
  /** The champion's class, used to narrow the search when the class icon was read. */
  championClass?: ChampionClass | null;
  image: RgbaImage;
}

export interface Candidate {
  id: string;
  /** Similarity, 0 to 1 (1 = identical). */
  score: number;
}

export interface CardReading {
  layout: string;
  stars: number;
  rank: number | null;
  signature: number | null;
  /** 0 = none, null = could not be read (crest present but unclear, or card cut off). */
  ascension: number | null;
  /** The ascension was read, but another value looks much the same at this size. */
  ascensionDoubt?: boolean;
  /** Rank and signature come from the text reader, not from the shapes of the digits: less to be trusted. */
  textRead?: boolean;
  championClass: ChampionClass | null;
  /** Best guesses for the champion, best first. */
  candidates: Candidate[];
  /** Raw text read from the card, for the review screen and the benchmark. */
  rankLineText: string;
  /** Silver stars (My Champions screen only; the Battle Deck does not show it). */
  awakened?: boolean | null;
  clipped: boolean;
  /** Where the card was found, for debugging overlays. */
  box: Rect;
  /** Look of the card art, to recognise the same card in another screenshot. */
  fingerprint: Float32Array;
  /** Which screenshot of the batch this came from (set by the caller). */
  sourceIndex?: number | undefined;
}
