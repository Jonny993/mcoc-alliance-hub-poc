/** The address part of an alliance: its tag without symbols, e.g. "XMN·D" is served at /xmnd. */
export function toSlug(tag: string): string {
  return tag
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/** The sections that belong to an alliance and live under /<slug>/. */
export const allianceSections = [
  "war",
  "defense",
  "counters",
  "videos",
  "roster",
  "members",
  "stats",
  "admin",
  "season",
] as const;

/** First path segments used by the app itself: no alliance can take them. */
export const reservedSlugs: ReadonlySet<string> = new Set([
  ...allianceSections,
  "activity",
  "api",
  "assets",
  "champions",
  "commons",
  "dashboard",
  "guide",
  "health",
  "hub",
  "icons",
  "invite",
  "login",
  "more",
  "notifications",
  "relics",
  "settings",
  "welcome",
]);

export function isAllianceSection(segment: string | undefined): boolean {
  return allianceSections.some((section) => section === segment);
}

/** The address of an alliance section, or the dashboard when no alliance is chosen. */
export function sectionHref(slug: string | undefined, path: string): string {
  const section = path.split("/")[1]?.split("?")[0];
  if (!isAllianceSection(section)) return path;
  return slug ? `/${slug}${path}` : "/dashboard";
}

/** Cookie with the slug of the last alliance visited. Never trusted: checked on every request. */
export const ALLIANCE_COOKIE = "alliance";
/** Request header the proxy sets with the slug in the address. */
export const ALLIANCE_HEADER = "x-alliance";
