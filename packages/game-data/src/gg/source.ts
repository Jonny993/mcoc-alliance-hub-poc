/** The community champion data the weekly refresh reads: a handful of static JSON files. */
export const GG_SOURCE = "mcoc-gg";
export const GG_ORIGIN = "https://mcoc.gg";

export const GG_FILES = [
  "champions",
  "relics",
  "relics_abilities",
  "relics_attributes",
  "abilities",
  "immunities",
  "tags",
  "synergies",
  "focus",
] as const;
export type GgFileName = (typeof GG_FILES)[number];

export function ggFileUrl(name: GgFileName): string {
  return `${GG_ORIGIN}/json/${name}.json`;
}
