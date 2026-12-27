import { isSmallDigit, readAscension } from "./ascension";
import { readClassIcon } from "./class-icon";
import { prepareForOcr } from "./image";
import { readLineNumbers } from "./digits";
import {
  battleDeckAnySizeLayout,
  battleDeckCroppedLayout,
  battleDeckLayout,
} from "./layouts/battle-deck";
import { myChampionsLayout } from "./layouts/my-champions";
import type { NamedChampion } from "./names";
import { readMyChampionsCard } from "./read-my-champions";
import { parseRankLine } from "./parse";
import { fixSlashedZeros } from "./zeros";
import { fingerprint, type PortraitIndex } from "./portrait-index";
import type { CardGeometry, CardLayout, CardReading, RgbaImage, TextReader } from "./types";

export interface ReadOptions {
  reader: TextReader;
  portraits: PortraitIndex;
  /** Champion names, to read the My Champions screen (it prints the name). */
  champions?: NamedChampion[];
  /** Layouts to try, in order. The first one that finds cards wins. */
  layouts?: CardLayout[];
  /** Index of this screenshot in the batch; lets the merge tell two screenshots apart. */
  sourceIndex?: number;
  /** Called after each card, for a progress bar. */
  onProgress?: (done: number, total: number) => void;
}

/**
 * The order matters. On a Battle Deck screenshot that is slightly brighter or smaller than usual (as a phone
 * can deliver it) the My Champions layout may find a few cards that are not there, so the Battle Deck, which
 * measures the stars reliably, goes first, followed by a cropped Battle Deck, which needs readable rank lines.
 */
export const defaultLayouts: CardLayout[] = [
  battleDeckLayout,
  battleDeckCroppedLayout,
  myChampionsLayout,
  battleDeckAnySizeLayout,
];

/** Puts the zeros back into the digits after "Sig." */
function correctZeros(image: RgbaImage, card: CardGeometry, text: string): string {
  const match = /^(.*Sig\D*)(\d+)\s*$/.exec(text);
  if (!match) return text;
  return match[1]! + fixSlashedZeros(image, card.rankLine, match[2]!);
}

/**
 * Sizes to read the line at, for a line `RANK_LINE_WIDTH` pixels wide. On 125 real lines none of these gives a
 * wrong number except the last two, which are slower and read some "Rank 5" as "Rank 3": they are only for the rare
 * line the others miss.
 */
const OCR_SCALES = [1.25, 1.5, 1, 1.75, 2, 3];
/** Below this width of the line the OCR is not to be trusted. */
const MIN_OCR_WIDTH = 130;
/** "Rank 5 Sig. 0" has 13 characters. A read far shorter than that saw no line at all. */
const SHORTEST_LINE = 6;
/** Width of the line on the reference screenshots (2556x1179). */
const RANK_LINE_WIDTH = 180;

/**
 * The shapes of the digits say it all, except on the odd line that is partly covered: that one goes to the OCR.
 * The game draws zeros with a slash, which the OCR sometimes takes for an 8 or a 9.
 * Read the line at a few sizes and keep the answer most readings agree on;
 * impossible values (a signature above 200) are thrown away first.
 */
async function readRankLine(image: RgbaImage, card: CardGeometry, reader: TextReader) {
  const numbers = readLineNumbers(image, card.rankLine);
  if (numbers) {
    return { rankLineText: `Rank ${numbers.rank} Sig. ${numbers.signature}`, ...numbers };
  }
  // On a small screenshot the OCR reads 209 for 200 and 68 for 60, time and again: better to have the user check.
  if (card.rankLine.width < MIN_OCR_WIDTH) return { rankLineText: "", rank: null, signature: null };
  const votes = new Map<string, { count: number; text: string; rank: number; signature: number }>();
  const fit = RANK_LINE_WIDTH / Math.max(1, card.rankLine.width);
  let firstText = "";
  let longest = 0;
  for (const scale of OCR_SCALES) {
    const text = await reader.read(
      prepareForOcr(image, card.rankLine, scale * fit, { invert: true }),
      {
        whitelist: "RankSig.0123456789 ",
      },
    );
    if (!firstText) firstText = text;
    longest = Math.max(longest, text.length);
    // Text faded out by an overlay: more reads will not help, and a digit seen in the noise is not one.
    if (scale === OCR_SCALES[1] && longest < SHORTEST_LINE) {
      return { rankLineText: firstText, rank: null, signature: null };
    }
    const parsed = parseRankLine(correctZeros(image, card, text));
    if (parsed.rank === null || parsed.signature === null) continue;
    const key = `${parsed.rank}|${parsed.signature}`;
    const entry = votes.get(key) ?? {
      count: 0,
      text,
      rank: parsed.rank,
      signature: parsed.signature,
    };
    entry.count++;
    if (!entry.text.includes("Sig")) entry.text = text;
    votes.set(key, entry);
    // Two agreeing reads are enough.
    if (entry.count >= 2 && entry.text.includes("Sig")) break;
  }
  // Numbers count only in a line that reads like one: a half-hidden line gives fragments ("Rank 4i 8" for
  // "Rank 4 Sig. 60"), and two sizes can agree on the same wrong fragment.
  const best = [...votes.values()]
    .filter((v) => v.text.includes("Sig"))
    .sort((a, b) => b.count - a.count)[0];
  if (best) {
    return { rankLineText: best.text, rank: best.rank, signature: best.signature, textRead: true };
  }
  return { rankLineText: firstText, rank: null, signature: null };
}

async function readCard(
  image: RgbaImage,
  card: CardGeometry,
  options: ReadOptions,
): Promise<CardReading> {
  const { reader, portraits } = options;
  if (card.layout === "my-champions") {
    return readMyChampionsCard(image, card, {
      reader,
      portraits,
      sourceIndex: options.sourceIndex,
      ...(options.champions ? { champions: options.champions } : {}),
    });
  }
  const { rankLineText, rank, signature, textRead } = await readRankLine(image, card, reader);
  const championClass =
    card.classIcon && !card.clipped ? readClassIcon(image, card.classIcon) : null;
  let ascension: number | null = 0;
  if (card.ascensionCrest && card.ascensionDigit && !card.clipped) {
    ascension = await readAscension(image, card.ascensionCrest, card.ascensionDigit, reader, {
      sharp: card.cropped,
    });
  } else if (card.clipped) {
    ascension = null;
  }
  // Text faded out by an overlay (the bottom row on some screens): nothing below the stars can be trusted.
  if (rank === null && signature === null) ascension = null;
  return {
    layout: card.layout,
    stars: card.stars,
    rank,
    signature,
    ...(textRead ? { textRead } : {}),
    ascension,
    ascensionDoubt: ascension === 3 && !!card.ascensionDigit && isSmallDigit(card.ascensionDigit),
    championClass,
    candidates: portraits.match(image, card.portrait, { championClass, limit: 3 }),
    rankLineText,
    clipped: card.clipped,
    box: card.portrait,
    fingerprint: fingerprint(image, card.portrait),
    sourceIndex: options.sourceIndex,
  };
}

/** Reads every card found in one screenshot. */
export async function readScreenshot(
  image: RgbaImage,
  options: ReadOptions,
): Promise<CardReading[]> {
  for (const layout of options.layouts ?? defaultLayouts) {
    const cards = layout.detect(image);
    if (cards.length === 0) continue;
    const readings: CardReading[] = [];
    for (const card of cards) {
      readings.push(await readCard(image, card, options));
      options.onProgress?.(readings.length, cards.length);
    }
    return readings;
  }
  return [];
}
