import { mayPlan, type AccessRole } from "@/features/auth/access-rules";

/** The pages of the Admin group: for a plain member they do not exist. */
const plannerSections = new Set(["members", "season", "stats", "admin"]);

/**
 * Whether a saved page may still be reopened: the alliance is still one of theirs, and a plain
 * member is not sent back to a page only officers can see. Otherwise the app opens the landing
 * page, and a forbidden page never becomes the one the app reopens on.
 */
export function mayReopen(
  page: string,
  alliances: readonly { slug: string; role: AccessRole }[],
): boolean {
  const [, slug, section] = page.split("?")[0]?.split("/") ?? [];
  const alliance = alliances.find((entry) => entry.slug === slug);
  if (!alliance) return false;
  return !plannerSections.has(section ?? "") || mayPlan(alliance.role);
}
