import { allianceSections, reservedSlugs } from "@/features/alliance/slug";

const otherSections = ["dashboard", "settings", "guide", "notifications"] as const;
const commonsSections = ["champions", "relics", "game-settings"] as const;

/** A page the log knows: the alliance it belongs to (by address) and its section. */
export interface LoggedPage {
  slug: string | undefined;
  section: string;
}

/** Which section a path opens, or undefined for pages that are not logged. */
export function loggedPage(pathname: string): LoggedPage | undefined {
  const [first, second] = pathname.split("?")[0]?.split("/").filter(Boolean) ?? [];
  if (!first) return undefined;
  if (first === "commons") {
    return commonsSections.find((s) => s === second)
      ? { slug: undefined, section: second as string }
      : undefined;
  }
  if (otherSections.some((s) => s === first)) return { slug: undefined, section: first };
  if (reservedSlugs.has(first) || !second) return undefined;
  return allianceSections.some((s) => s === second) ? { slug: first, section: second } : undefined;
}

/** Sections shown in the log filter, in menu order. */
export const loggedSections: readonly string[] = [
  ...allianceSections,
  ...commonsSections,
  ...otherSections,
];

/** A visit that follows another one on the same section within this time is the same visit. */
export const visitWindowMinutes = 30;
/** How often at most the app writes that a person is around. */
export const presenceMinutes = 5;
/** "Online" means seen within this time. */
export const onlineMinutes = 5;
/** Entries older than this are deleted. */
export const keepDays = 90;
