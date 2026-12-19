export * from "./types";
export { battleDeckLayout, findStarRows } from "./layouts/battle-deck";
export { parseRankLine, classFromHue } from "./parse";
export { readClassIcon } from "./class-icon";
export { resample, prepareForOcr, clampRect } from "./image";
export { myChampionsLayout, findCardRows } from "./layouts/my-champions";
export { detectLayout } from "./detect-layout";
export { readAwakened } from "./awakened";
export { hasAscensionCrest, readAscension } from "./ascension";
export { matchChampionName, normalizeName, type NamedChampion } from "./names";
export {
  readMyChampionsCard,
  type MyChampionsOptions,
  type MyChampionsReading,
} from "./read-my-champions";
