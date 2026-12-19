import { readAscension } from "./ascension";
import { readAwakened } from "./awakened";
import { readClassIcon } from "./class-icon";
import { prepareForOcr } from "./image";
import { matchChampionName, type NamedChampion } from "./names";
import { fingerprint, type PortraitIndex } from "./portrait-index";
import type { CardGeometry, CardReading, RgbaImage, TextReader } from "./types";

const NAME_CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -'.&()";

/** A printed name that matches this well is taken as the champion; below it the portrait is asked too. */
const NAME_SCORE_OK = 0.85;

export interface MyChampionsOptions {
  /** Champions to match the printed name against. Without them only the portrait is used. */
  champions?: NamedChampion[];
  reader: TextReader;
  portraits?: PortraitIndex;
  /** Which screenshot of the import this is, to tell overlapping sightings apart. */
  sourceIndex?: number | undefined;
}

/**
 * Reads one card of the "My Champions" screen. The screen shows the champion's name, stars, class,
 * ascension and whether it is awakened; it does not show rank or signature, which are returned
 * as null. `rankLineText` holds the raw name text.
 */
export async function readMyChampionsCard(
  image: RgbaImage,
  card: CardGeometry,
  options: MyChampionsOptions,
): Promise<CardReading> {
  const championClass = card.classIcon ? readClassIcon(image, card.classIcon) : null;
  const nameText = card.nameLine
    ? await options.reader.read(prepareForOcr(image, card.nameLine, 2.5), {
        whitelist: NAME_CHARACTERS,
      })
    : "";
  const ascension =
    card.ascensionCrest && card.ascensionDigit && !card.clipped
      ? await readAscension(image, card.ascensionCrest, card.ascensionDigit, options.reader)
      : card.clipped
        ? null
        : 0;

  let candidates = matchChampionName(nameText, options.champions ?? [], {
    championClass,
    limit: 3,
  });
  if ((candidates[0]?.score ?? 0) < NAME_SCORE_OK && options.portraits) {
    // The name was not clear: the art is a worse guide here (the crop differs from the Battle Deck's)
    // but better than nothing. Its lower scores make the review screen flag the card.
    const byArt = options.portraits.match(image, card.portrait, { championClass, limit: 3 });
    if ((byArt[0]?.score ?? 0) > (candidates[0]?.score ?? 0)) candidates = byArt;
  }
  return {
    layout: card.layout,
    stars: card.stars,
    rank: null,
    signature: null,
    ascension,
    awakened: card.starRow ? readAwakened(image, card.starRow) : null,
    championClass,
    candidates,
    rankLineText: nameText,
    clipped: card.clipped,
    box: card.portrait,
    fingerprint: fingerprint(image, card.portrait),
    sourceIndex: options.sourceIndex,
  };
}
