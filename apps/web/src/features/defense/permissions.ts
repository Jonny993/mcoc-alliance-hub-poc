import "server-only";

import { getAccess } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";

/** Who may plan the defense and the war: officers of the alliance and the hub admin. */
export async function canPlanDefense(): Promise<boolean> {
  return mayPlan((await getAccess())?.role);
}
