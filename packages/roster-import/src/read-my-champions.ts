import { readAscension } from "./ascension";
import { readAwakened } from "./awakened";
import { readClassIcon } from "./class-icon";
import { prepareForOcr } from "./image";
import { matchChampionName, type NamedChampion } from "./names";
import type { Candidate, CardGeometry, ChampionClass, Rect, RgbaImage, TextReader } from "./types";

/** What one card of the "My Champions" screen says. Rank and signature are not on this screen. */
export interface MyChampionsReading {
  layout: "my-champions";
  stars: number;
  /** Silver stars. Awakened is the same as a signature level above 0. Null when the stars could not be told apart. */
  awakened: boolean | null;
  /** 0 when the card has no badge; null when the badge is there but its digit was not read. */
  ascension: number | null;
  championClass: ChampionClass | null;
  /** Best guesses for the champion, best first. */
  candidates: Candidate[];
  /** Raw name text, for the review screen and the benchmark. */
  nameText: string;
  clipped: boolean;
  /** The portrait, to compare with our own portraits when the name is not enough. */
  portrait: Rect;
}

const NAME_CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -'.&()";

export interface MyChampionsOptions {
  champions: NamedChampion[];
  reader: TextReader;
  /** Highest ascension level the digit may have. */
  maxAscension?: number;
}

/** Reads one card found by the "My Champions" layout. */
export async function readMyChampionsCard(
  image: RgbaImage,
  card: CardGeometry,
  options: MyChampionsOptions,
): Promise<MyChampionsReading> {
  const championClass = card.classIcon ? readClassIcon(image, card.classIcon) : null;
  const nameText = card.nameLine
    ? await options.reader.read(prepareForOcr(image, card.nameLine, 2.5), {
        whitelist: NAME_CHARACTERS,
      })
    : "";
  const ascension =
    card.ascensionCrest && card.ascensionDigit
      ? await readAscension(
          image,
          card.ascensionCrest,
          card.ascensionDigit,
          options.reader,
          options.maxAscension,
        )
      : 0;
  return {
    layout: "my-champions",
    stars: card.stars,
    awakened: card.starRow ? readAwakened(image, card.starRow) : null,
    ascension,
    championClass,
    candidates: matchChampionName(nameText, options.champions, { championClass }),
    nameText,
    clipped: card.clipped,
    portrait: card.portrait,
  };
}
