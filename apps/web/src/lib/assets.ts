import "server-only";

import { z } from "zod";

import type { ChampionClass } from "@mcoc/db/schema";

const classes: readonly ChampionClass[] = [
  "cosmic",
  "tech",
  "mutant",
  "skill",
  "science",
  "mystic",
];

// Only ASSET_BASE_URL is read here, not the full server env: the app layout calls this
// during `next build`, where DATABASE_URL is not set (CI "checks" job).
const assetBaseSchema = z
  .object({
    ASSET_BASE_URL: z
      .string()
      .url("must be a valid URL")
      .or(z.literal("").transform(() => undefined))
      .optional(),
  })
  .transform((env) => env.ASSET_BASE_URL);

/** Where the art lives: `ASSET_BASE_URL` (private Blob, same layout) or the local `/assets` route. */
function base(): string {
  const configured = assetBaseSchema.parse(process.env);
  return (configured ?? "/assets").replace(/\/+$/, "");
}

/** Our own copy of a champion portrait. Callers pass the source-site URL as the fallback. */
export function championPortraitUrl(slug: string): string {
  return `${base()}/champions/${encodeURIComponent(slug)}.webp`;
}

/** Relic art by the source's image name (Kabam art, served from the private store). */
export function relicImageUrl(image: string): string {
  return `${base()}/relics/${encodeURIComponent(image)}.webp`;
}

/** Icon of an ability, immunity or stat focus by the source's icon name (white SVG, private store). */
export function effectIconUrl(icon: string): string {
  return `${base()}/gg-icons/${encodeURIComponent(icon)}.svg`;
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

/** Pictures of the tutorials: screenshots of the game, private like the rest of the art. */
export function tutorialImageUrls(names: readonly string[]): Record<string, string> {
  const root = base();
  return Object.fromEntries(names.map((name) => [name, `${root}/tutorial/${name}.webp`]));
}
