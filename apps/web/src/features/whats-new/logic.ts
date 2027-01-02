import { releases, type WhatsNewEntry, type WhatsNewItem } from "./releases";

export const whatsNewFlag = (id: string) => `whats-new:${id}`;

/** The newest release that has something to say to this person, or null. */
export function latestFor(
  officer: boolean,
  all: readonly WhatsNewEntry[] = releases,
): { id: string; intro: string; items: WhatsNewItem[] } | null {
  const entry = all[0];
  if (!entry) return null;
  const items = entry.items.filter((item) => officer || !item.officers);
  return items.length > 0 ? { id: entry.id, intro: entry.intro, items } : null;
}

/** "2 Jan 2027" for the entry's day, whether its id is a day or a moment. */
export function entryDate(id: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(id.includes("T") ? `${id}:00Z` : `${id}T00:00:00Z`));
}
