import "server-only";

import { serverEnv } from "@/lib/env";

import type { ChampionClass } from "@mcoc/db/schema";

const classes: readonly ChampionClass[] = [
  "cosmic",
  "tech",
  "mutant",
  "skill",
  "science",
  "mystic",
];

/** Where the art lives: `ASSET_BASE_URL` (private Blob, same layout) or the local `/assets` route. */
function base(): string {
  return (serverEnv().ASSET_BASE_URL ?? "/assets").replace(/\/+$/, "");
}

/** Our own copy of a champion portrait. Callers pass the source-site URL as the fallback. */
export function championPortraitUrl(slug: string): string {
  return `${base()}/champions/${encodeURIComponent(slug)}.webp`;
}

/** Original class icons, by class. Missing files fall back to the symbols in `@mcoc/ui`. */
export function classIconUrls(): Record<ChampionClass, string> {
  const root = base();
  return Object.fromEntries(classes.map((c) => [c, `${root}/classes/${c}.svg`])) as Record<
    ChampionClass,
    string
  >;
}

/** The "global" marker of the war (original art, same pipeline as the class icons). */
export function globalIconUrl(): string {
  return `${base()}/icons/global.webp`;
}
