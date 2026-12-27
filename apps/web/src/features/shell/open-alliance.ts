import { isAllianceSection } from "@/features/alliance/slug";
import type { AccessRole } from "@/features/auth/access-rules";

/** An alliance the viewer can enter, as the shell needs it. */
export interface ShellAlliance {
  slug: string;
  /** "[TAG] Name", for the header. */
  name: string;
  role: AccessRole;
}

/** The slug an address is about, when it is one of the viewer's alliances (/<slug>/war). */
export function slugInPath(
  alliances: readonly ShellAlliance[],
  pathname: string,
): string | undefined {
  const [slug, section] = pathname.split("/").filter(Boolean);
  // /<slug> alone redirects to the war plan.
  if (section !== undefined && !isAllianceSection(section)) return undefined;
  return alliances.find((alliance) => alliance.slug === slug)?.slug;
}
